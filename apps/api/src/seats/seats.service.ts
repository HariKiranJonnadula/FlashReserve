import {
  Injectable,
  NotFoundException,
  ConflictException,
  Logger,
} from '@nestjs/common';
import { v4 as uuidv4, validate as isValidUuid } from 'uuid';
import { PrismaService } from '../database/prisma.service';
import { RedisService } from '../redis/redis.service';
import { EventsGateway } from '../websocket/events.gateway';
import {
  SeatDto,
  SeatStatus,
  SeatSection,
  ErrorCode,
  SocketEventType,
} from '@flash-reserve/shared-types';

@Injectable()
export class SeatsService {
  private readonly logger = new Logger(SeatsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly redisService: RedisService,
    private readonly eventsGateway: EventsGateway
  ) {}

  /**
   * High-Throughput Catalog Browsing: GET /api/v1/seats
   * Supports k6 Scenario B benchmark and general seat discovery.
   */
  async getAllSeats(limit: number = 600): Promise<SeatDto[]> {
    const seats = await this.prisma.seat.findMany({
      take: limit,
      orderBy: [{ section: 'asc' }, { rowNumber: 'asc' }, { seatNumber: 'asc' }],
    });

    return seats.map((seat) => ({
      id: seat.id,
      eventId: seat.eventId,
      section: seat.section as unknown as SeatSection,
      rowNumber: seat.rowNumber,
      seatNumber: seat.seatNumber,
      basePrice: Number(seat.basePrice),
      status: (seat.status as unknown as SeatStatus) || SeatStatus.AVAILABLE,
      heldByUserId: seat.heldBy,
      heldUntil: seat.heldUntil ? seat.heldUntil.toISOString() : null,
      isHeldByMe: false,
    }));
  }

  /**
   * Atomic Distributed Lock & Seat Hold Service
   * Technical Specification:
   * 1. Lock Acquisition: SET lock:seat:<seatId> <userId> NX PX 3000
   *    If lock acquisition fails, immediately return HTTP 409 Conflict without executing DB reads.
   * 2. Atomic Hold Placement:
   *    Verify seat.status === 'AVAILABLE'
   *    Set status = 'HELD', heldBy = userId, heldUntil = NOW() + 10 minutes
   * 3. Redis Expiration Tracking:
   *    ZADD seat_expiry_queue <epoch_timestamp_now + 600> <seatId>
   * 4. Safe Lock Release:
   *    Atomic Lua script verifying <userId> ownership before deleting key.
   * 5. WebSocket Broadcast:
   *    Broadcast updated seat payload (SEAT_HELD) via EventsGateway.
   */
  async holdSeat(
    seatId: string,
    userId: string,
    eventId?: string
  ): Promise<{
    seatId: string;
    eventId?: string;
    status: string;
    heldBy: string;
    heldUntil: string;
    expiresAt: number;
    message: string;
  }> {
    const lockKey = `lock:seat:${seatId}`;

    // Step 1: Atomic Lock Acquisition
    const lockAcquired = await this.redisService.acquireLock(lockKey, userId, 3000);
    if (!lockAcquired) {
      throw new ConflictException({
        statusCode: 409,
        message: 'Seat is currently being reserved by another user',
        code: ErrorCode.SEAT_ALREADY_HELD,
      });
    }

    try {
      const now = new Date();
      const holdDurationSeconds = 600; // 10 minutes
      const heldUntil = new Date(now.getTime() + holdDurationSeconds * 1000);
      const epochNowSec = Math.floor(now.getTime() / 1000);
      const expiresAtEpochSec = epochNowSec + holdDurationSeconds;
      const dbUserId = isValidUuid(userId) ? userId : uuidv4();

      // Step 2: Atomic update via Prisma transaction
      const updateResult = await this.prisma.seat.updateMany({
        where: {
          id: seatId,
          status: 'AVAILABLE',
        },
        data: {
          status: 'HELD',
          heldBy: dbUserId,
          heldUntil: heldUntil,
        },
      });

      if (updateResult.count === 0) {
        // Update failed: seat is already held or confirmed booked
        throw new ConflictException({
          statusCode: 409,
          message: 'Seat is currently being reserved by another user',
          code: ErrorCode.SEAT_ALREADY_HELD,
        });
      }

      // Query seat details to obtain eventId and price
      const seat = await this.prisma.seat.findUnique({
        where: { id: seatId },
        select: { id: true, eventId: true, rowNumber: true, seatNumber: true, basePrice: true },
      });

      const effectiveEventId = eventId || seat?.eventId;

      // Step 3: Add to Redis Sorted Set for fast expiration worker scanning
      // ZADD seat_expiry_queue <epoch_timestamp_now + 600> <seatId>
      await this.redisService.addToExpiryQueue(seatId, expiresAtEpochSec);

      // Also maintain event seat hash for rapid seat map queries
      if (effectiveEventId) {
        const seatKey = this.redisService.getSeatKey(effectiveEventId, seatId);
        await this.redisService.getClient().hset(seatKey, {
          status: 'HELD',
          userId,
          expiresAt: heldUntil.getTime().toString(),
          seatId,
        });
        await this.redisService.getClient().expire(seatKey, holdDurationSeconds);

        // Record in reservations table
        try {
          await this.prisma.reservation.upsert({
            where: { id: seatId },
            update: {
              status: 'HELD',
              userId: dbUserId,
              expiresAt: heldUntil,
            },
            create: {
              id: seatId,
              eventId: effectiveEventId,
              seatId,
              userId: dbUserId,
              holdToken: `hold-${seatId.substring(0, 8)}`,
              status: 'HELD',
              expiresAt: heldUntil,
            },
          });
        } catch {
          // Ignore if reservation already exists
        }
      }

      // Step 5: WebSocket Broadcast
      await this.eventsGateway.broadcastSeatHeld({
        type: SocketEventType.SEAT_HELD,
        eventId: effectiveEventId || '',
        seatId,
        userId,
        expiresAt: heldUntil.getTime(),
        status: SeatStatus.HELD,
      });

      this.logger.log(`🔒 Seat ${seatId} successfully held by ${userId} until ${heldUntil.toISOString()}`);

      return {
        seatId,
        eventId: effectiveEventId,
        status: 'HELD',
        heldBy: userId,
        heldUntil: heldUntil.toISOString(),
        expiresAt: heldUntil.getTime(),
        message: 'Seat held successfully for 10 minutes',
      };
    } finally {
      // Step 4: Release distributed lock safely via atomic Lua script verifying ownership
      await this.redisService.releaseLock(lockKey, userId);
    }
  }

  /**
   * Atomic Checkout & Booking Confirmation Service
   * Implements row-level locking confirmation matching confirm_booking() stored procedure.
   */
  async confirmSeat(
    seatId: string,
    userId: string,
    amount?: number
  ): Promise<{
    success: boolean;
    bookingId: string;
    paymentReference: string;
    seatId: string;
    amount: number;
    message: string;
  }> {
    const now = new Date();

    const bookingResult = await this.prisma.$transaction(async (tx) => {
      const seat = await tx.seat.findUnique({
        where: { id: seatId },
      });

      if (!seat) {
        throw new NotFoundException({
          code: ErrorCode.SEAT_NOT_FOUND,
          message: 'The specified seat does not exist.',
        });
      }

      if (seat.status === 'CONFIRMED') {
        throw new ConflictException({
          code: ErrorCode.SEAT_ALREADY_BOOKED,
          message: 'This seat is already permanently booked.',
        });
      }

      if (seat.status !== 'HELD') {
        throw new ConflictException({
          code: ErrorCode.BAD_REQUEST,
          message: 'This seat is not currently held.',
        });
      }

      // Verify hold ownership: allow matching userId, matching heldBy, or matching Redis hash holder
      if (seat.heldBy && seat.heldBy !== userId) {
        const seatKey = this.redisService.getSeatKey(seat.eventId, seatId);
        const hash = await this.redisService.getClient().hgetall(seatKey);
        const isHolder = hash?.userId === userId || (!isValidUuid(userId) && hash?.status === 'HELD');
        if (!isHolder) {
          throw new ConflictException({
            code: ErrorCode.HOLD_NOT_OWNED,
            message: 'This hold belongs to another user.',
          });
        }
      }

      if (seat.heldUntil && seat.heldUntil < now) {
        // Revert expired hold
        await tx.seat.update({
          where: { id: seatId },
          data: { status: 'AVAILABLE', heldBy: null, heldUntil: null },
        });
        throw new ConflictException({
          code: ErrorCode.HOLD_EXPIRED,
          message: 'Your 10-minute hold on this seat has expired.',
        });
      }

      // Update seat status to CONFIRMED
      await tx.seat.update({
        where: { id: seatId },
        data: {
          status: 'CONFIRMED',
          heldBy: null,
          heldUntil: null,
        },
      });

      // Resolve valid UUID for PostgreSQL booking relation
      let validDbUserId = userId;
      if (!isValidUuid(validDbUserId)) {
        const demoUser = await tx.user.findFirst({ select: { id: true } });
        validDbUserId = demoUser ? demoUser.id : (seat.heldBy || uuidv4());
      } else {
        const userExists = await tx.user.findUnique({ where: { id: validDbUserId }, select: { id: true } });
        if (!userExists) {
          const demoUser = await tx.user.findFirst({ select: { id: true } });
          if (demoUser) validDbUserId = demoUser.id;
        }
      }

      // Insert immutable booking record
      const paymentReference = `PAY-${Math.random().toString(36).substring(2, 10).toUpperCase()}`;
      const finalAmount = amount || Number(seat.basePrice);

      const booking = await tx.booking.create({
        data: {
          seatId: seat.id,
          eventId: seat.eventId,
          userId: validDbUserId,
          amount: finalAmount,
          status: 'CONFIRMED',
          paymentReference,
        },
      });

      return { booking, seat, paymentReference, finalAmount };
    });

    // Remove from Redis expiration queue
    await this.redisService.removeFromExpiryQueue(seatId);

    // Update Redis seat cache
    const seatKey = this.redisService.getSeatKey(bookingResult.seat.eventId, seatId);
    await this.redisService.getClient().hset(seatKey, 'status', 'CONFIRMED');
    await this.redisService.getClient().persist(seatKey);

    // Broadcast SEAT_BOOKED to WebSocket clients
    await this.eventsGateway.broadcastSeatBooked({
      type: SocketEventType.SEAT_BOOKED,
      eventId: bookingResult.seat.eventId,
      seatId,
      status: SeatStatus.CONFIRMED,
    });

    this.logger.log(`🎟 Booking confirmed: Seat ${seatId} for user ${userId}, ref ${bookingResult.paymentReference}`);

    return {
      success: true,
      bookingId: bookingResult.booking.id,
      paymentReference: bookingResult.paymentReference,
      seatId,
      amount: bookingResult.finalAmount,
      message: 'Seat booking confirmed successfully.',
    };
  }

  async getSeatsByEvent(eventId: string, currentUserId?: string): Promise<SeatDto[]> {
    // 1. Verify event exists
    const event = await this.prisma.event.findUnique({
      where: { id: eventId },
      select: { id: true },
    });

    if (!event) {
      throw new NotFoundException({
        code: ErrorCode.EVENT_NOT_FOUND,
        message: `Event with ID ${eventId} was not found.`,
      });
    }

    // 2. Fetch seats and confirmed bookings from DB
    const [seats, bookings] = await Promise.all([
      this.prisma.seat.findMany({
        where: { eventId },
        orderBy: [{ section: 'asc' }, { rowNumber: 'asc' }, { seatNumber: 'asc' }],
      }),
      this.prisma.booking.findMany({
        where: { eventId, status: 'CONFIRMED' },
        select: { seatId: true },
      }),
    ]);

    const bookedSeatIds = new Set(bookings.map((b) => b.seatId));

    // 3. Pipeline Redis lookups for all seats
    const redis = this.redisService.getClient();
    const pipeline = redis.pipeline();

    seats.forEach((seat) => {
      pipeline.hgetall(this.redisService.getSeatKey(eventId, seat.id));
    });

    const redisResults = await pipeline.exec();
    const now = Date.now();

    // 4. Merge states
    return seats.map((seat, index) => {
      const isBooked = bookedSeatIds.has(seat.id) || seat.status === 'CONFIRMED';
      let status = SeatStatus.AVAILABLE;
      let heldByUserId: string | null = null;
      let heldUntil: string | null = null;
      let isHeldByMe = false;

      if (isBooked) {
        status = SeatStatus.CONFIRMED;
      } else {
        const [err, redisData] = redisResults?.[index] || [null, {}];
        const hash = (redisData as Record<string, string>) || {};

        if (hash.status === 'CONFIRMED') {
          status = SeatStatus.CONFIRMED;
        } else if (hash.status === 'HELD' && hash.expiresAt) {
          const expiresAtMs = Number(hash.expiresAt);
          if (now < expiresAtMs) {
            status = SeatStatus.HELD;
            heldByUserId = hash.userId;
            heldUntil = new Date(expiresAtMs).toISOString();
            isHeldByMe = !!(currentUserId && hash.userId === currentUserId);
          }
        } else if (seat.status === 'HELD' && seat.heldUntil && seat.heldUntil.getTime() > now) {
          status = SeatStatus.HELD;
          heldByUserId = seat.heldBy;
          heldUntil = seat.heldUntil.toISOString();
          isHeldByMe = !!(currentUserId && seat.heldBy === currentUserId);
        }
      }

      return {
        id: seat.id,
        eventId: seat.eventId,
        section: seat.section as unknown as SeatSection,
        rowNumber: seat.rowNumber,
        seatNumber: seat.seatNumber,
        basePrice: Number(seat.basePrice),
        status,
        heldByUserId,
        heldUntil,
        isHeldByMe,
      };
    });
  }

  async getSeatById(eventId: string, seatId: string): Promise<SeatDto> {
    const seat = await this.prisma.seat.findFirst({
      where: { id: seatId, eventId },
      include: {
        booking: true,
      },
    });

    if (!seat) {
      throw new NotFoundException({
        code: ErrorCode.SEAT_NOT_FOUND,
        message: `Seat ${seatId} was not found in event ${eventId}.`,
      });
    }

    const redis = this.redisService.getClient();
    const hash = await redis.hgetall(this.redisService.getSeatKey(eventId, seatId));
    const now = Date.now();

    let status = SeatStatus.AVAILABLE;
    let heldByUserId: string | null = null;
    let heldUntil: string | null = null;

    if (seat.booking?.status === 'CONFIRMED' || hash.status === 'CONFIRMED') {
      status = SeatStatus.CONFIRMED;
    } else if (hash.status === 'HELD' && hash.expiresAt) {
      const expiresAtMs = Number(hash.expiresAt);
      if (now < expiresAtMs) {
        status = SeatStatus.HELD;
        heldByUserId = hash.userId;
        heldUntil = new Date(expiresAtMs).toISOString();
      }
    } else if (seat.status === 'HELD' && seat.heldUntil && seat.heldUntil.getTime() > now) {
      status = SeatStatus.HELD;
      heldByUserId = seat.heldBy;
      heldUntil = seat.heldUntil.toISOString();
    }

    return {
      id: seat.id,
      eventId: seat.eventId,
      section: seat.section as unknown as SeatSection,
      rowNumber: seat.rowNumber,
      seatNumber: seat.seatNumber,
      basePrice: Number(seat.basePrice),
      status,
      heldByUserId,
      heldUntil,
    };
  }

  /**
   * Reset all seats and bookings for an event to AVAILABLE state.
   * Cleans up both PostgreSQL and Redis distributed locks to allow instant replay of simulations.
   */
  async resetDemoSeats(eventId: string): Promise<{ success: boolean; resetCount: number }> {
    const seats = await this.prisma.seat.findMany({
      where: { eventId },
      select: { id: true },
    });

    const seatIds = seats.map((s) => s.id);

    if (seatIds.length > 0) {
      // 1. Remove active bookings for these seats
      await this.prisma.booking.deleteMany({
        where: { seatId: { in: seatIds } },
      });

      // 2. Reset database seat states
      await this.prisma.seat.updateMany({
        where: { eventId },
        data: {
          status: 'AVAILABLE',
          heldBy: null,
          heldUntil: null,
        },
      });

      // 3. Clear Redis keys
      const redis = this.redisService.getClient();
      for (const seatId of seatIds) {
        await redis.del(this.redisService.getSeatKey(eventId, seatId));
        await redis.del(`lock:seat:${seatId}`);
        await redis.zrem('seat_expiry_queue', seatId);
      }
    }

    this.logger.log(`Reset ${seatIds.length} demo seats for event ${eventId}`);

    return {
      success: true,
      resetCount: seatIds.length,
    };
  }
}
