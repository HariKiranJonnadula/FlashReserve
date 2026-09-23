import {
  Injectable,
  ConflictException,
  NotFoundException,
  ForbiddenException,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../database/prisma.service';
import { RedisService } from '../redis/redis.service';
import { EventsGateway } from '../websocket/events.gateway';
import {
  HoldSeatResponseDto,
  ReservationSummaryDto,
  ReservationStatus,
  SeatSection,
  ErrorCode,
  SocketEventType,
  SeatStatus,
} from '@flash-reserve/shared-types';
import { v4 as uuidv4 } from 'uuid';

@Injectable()
export class ReservationsService {
  private readonly logger = new Logger(ReservationsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly redisService: RedisService,
    private readonly eventsGateway: EventsGateway,
    private readonly configService: ConfigService
  ) {}

  async holdSeat(
    eventId: string,
    seatId: string,
    userId: string,
    requestId?: string
  ): Promise<HoldSeatResponseDto> {
    // 1. Verify seat exists and fetch true server-side price
    const seat = await this.prisma.seat.findFirst({
      where: { id: seatId, eventId },
      include: { booking: true },
    });

    if (!seat) {
      throw new NotFoundException({
        code: ErrorCode.SEAT_NOT_FOUND,
        message: 'The selected seat does not exist.',
      });
    }

    if (seat.booking?.status === 'CONFIRMED') {
      throw new ConflictException({
        code: ErrorCode.SEAT_ALREADY_BOOKED,
        message: 'This seat is already booked permanently.',
      });
    }

    const holdDurationSeconds =
      this.configService.get<number>('reservation.holdDurationSeconds') || 600;
    const now = Date.now();
    const expiresAt = now + holdDurationSeconds * 1000;
    const holdToken = uuidv4();
    const price = Number(seat.basePrice);

    // 2. Execute atomic Redis Lua script
    const acquired = await this.redisService.holdSeat({
      eventId,
      seatId,
      userId,
      holdToken,
      expiresAt,
      ttlSeconds: holdDurationSeconds,
      price,
    });

    if (!acquired) {
      this.logger.warn(
        `Hold conflict on seat ${seatId} (Event: ${eventId}) for user ${userId} [Req: ${requestId}]`
      );
      throw new ConflictException({
        code: ErrorCode.SEAT_ALREADY_HELD,
        message: 'The selected seat is currently unavailable or held by another user.',
      });
    }

    // 3. Persist reservation record in PostgreSQL with Compensation Pattern
    try {
      await this.prisma.reservation.create({
        data: {
          eventId,
          seatId,
          userId,
          holdToken,
          status: 'HELD',
          expiresAt: new Date(expiresAt),
        },
      });

      // Audit Log
      await this.prisma.auditLog.create({
        data: {
          eventId,
          seatId,
          userId,
          eventType: 'SEAT_HELD',
          payload: { holdToken, expiresAt, price },
          requestId,
        },
      });
    } catch (dbError) {
      this.logger.error(
        `PostgreSQL reservation insert failed. Initiating Redis hold compensation release: ${dbError.message}`
      );
      // Compensation: Rollback Redis state
      await this.redisService.releaseSeat({ eventId, seatId, holdToken });
      throw new InternalServerErrorException({
        code: ErrorCode.INTERNAL_ERROR,
        message: 'Failed to persist reservation. Please try again.',
      });
    }

    // 4. Publish real-time event to WebSocket cluster
    await this.eventsGateway.broadcastSeatHeld({
      type: SocketEventType.SEAT_HELD,
      eventId,
      seatId,
      userId,
      expiresAt,
      status: SeatStatus.HELD,
    });

    this.logger.log(
      JSON.stringify({
        event: 'SEAT_STATE_CHANGED',
        from: 'AVAILABLE',
        to: 'HELD',
        eventId,
        seatId,
        userId,
        holdToken,
        expiresAt,
        requestId,
      })
    );

    return {
      seatId,
      eventId,
      holdToken,
      expiresAt,
      remainingSeconds: holdDurationSeconds,
      price,
    };
  }

  async cancelHold(
    eventId: string,
    seatId: string,
    userId: string,
    holdToken?: string,
    requestId?: string
  ): Promise<{ success: boolean; message: string }> {
    // 1. Verify hold in Redis or DB
    const seatKey = this.redisService.getSeatKey(eventId, seatId);
    const hash = await this.redisService.getClient().hgetall(seatKey);

    if (hash.status === 'CONFIRMED') {
      throw new ConflictException({
        code: ErrorCode.SEAT_ALREADY_BOOKED,
        message: 'Cannot cancel a confirmed booking.',
      });
    }

    if (hash.userId && hash.userId !== userId) {
      throw new ForbiddenException({
        code: ErrorCode.HOLD_NOT_OWNED,
        message: 'You cannot cancel a hold belonging to another user.',
      });
    }

    // 2. Atomic release in Redis
    await this.redisService.releaseSeat({
      eventId,
      seatId,
      holdToken: holdToken || hash.holdToken,
    });

    // 3. Mark DB reservation as CANCELLED
    await this.prisma.reservation.updateMany({
      where: {
        eventId,
        seatId,
        userId,
        status: 'HELD',
      },
      data: {
        status: 'CANCELLED',
      },
    });

    // 4. Broadcast SEAT_RELEASED
    await this.eventsGateway.broadcastSeatReleased({
      type: SocketEventType.SEAT_RELEASED,
      eventId,
      seatId,
      status: SeatStatus.AVAILABLE,
    });

    this.logger.log(
      JSON.stringify({
        event: 'SEAT_STATE_CHANGED',
        from: 'HELD',
        to: 'AVAILABLE',
        eventId,
        seatId,
        userId,
        reason: 'USER_CANCELLED',
        requestId,
      })
    );

    return { success: true, message: 'Hold cancelled successfully.' };
  }

  async getUserReservations(userId: string): Promise<ReservationSummaryDto[]> {
    const reservations = await this.prisma.reservation.findMany({
      where: { userId },
      include: {
        event: { select: { name: true } },
        seat: { select: { section: true, rowNumber: true, seatNumber: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });

    return reservations.map((r) => ({
      id: r.id,
      eventId: r.eventId,
      eventName: r.event.name,
      seatId: r.seatId,
      seatLabel: `${r.seat.rowNumber}${r.seat.seatNumber.toString().padStart(2, '0')}`,
      section: r.seat.section as unknown as SeatSection,
      status: r.status as unknown as ReservationStatus,
      expiresAt: r.expiresAt.toISOString(),
      createdAt: r.createdAt.toISOString(),
    }));
  }
}
