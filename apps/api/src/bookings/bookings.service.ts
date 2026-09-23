import {
  Injectable,
  ConflictException,
  ForbiddenException,
  NotFoundException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { RedisService } from '../redis/redis.service';
import { EventsGateway } from '../websocket/events.gateway';
import {
  ConfirmBookingRequestDto,
  ConfirmBookingResponseDto,
  BookingSummaryDto,
  BookingStatus,
  SeatSection,
  ErrorCode,
  SocketEventType,
  SeatStatus,
} from '@flash-reserve/shared-types';

@Injectable()
export class BookingsService {
  private readonly logger = new Logger(BookingsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly redisService: RedisService,
    private readonly eventsGateway: EventsGateway
  ) {}

  async confirmBooking(
    eventId: string,
    seatId: string,
    userId: string,
    dto: ConfirmBookingRequestDto,
    requestId?: string
  ): Promise<ConfirmBookingResponseDto> {
    if (!dto.holdToken || !dto.paymentReference) {
      throw new BadRequestException({
        code: ErrorCode.BAD_REQUEST,
        message: 'holdToken and paymentReference are required.',
      });
    }

    // 1. Verify Seat in Database and get authoritative server price
    const seat = await this.prisma.seat.findFirst({
      where: { id: seatId, eventId },
      include: { booking: true },
    });

    if (!seat) {
      throw new NotFoundException({
        code: ErrorCode.SEAT_NOT_FOUND,
        message: 'Seat does not exist in this event.',
      });
    }

    if (seat.booking?.status === 'CONFIRMED') {
      throw new ConflictException({
        code: ErrorCode.SEAT_ALREADY_BOOKED,
        message: 'This seat is already booked permanently.',
      });
    }

    // 2. Atomic Redis Transition (HELD -> CONFIRMED)
    const redisResult = await this.redisService.confirmSeat({
      eventId,
      seatId,
      userId,
      holdToken: dto.holdToken,
    });

    if (!redisResult.success) {
      this.logger.warn(
        `Redis confirm rejected [Code: ${redisResult.errorCode}] for seat ${seatId}, user ${userId}`
      );
      if (redisResult.errorCode === 'HOLD_NOT_OWNED') {
        throw new ForbiddenException({
          code: ErrorCode.HOLD_NOT_OWNED,
          message: 'You cannot confirm a hold belonging to another user.',
        });
      }
      if (redisResult.errorCode === 'HOLD_EXPIRED') {
        throw new ConflictException({
          code: ErrorCode.HOLD_EXPIRED,
          message: 'Your hold on this seat has expired. Please select another seat.',
        });
      }
      if (redisResult.errorCode === 'SEAT_ALREADY_BOOKED') {
        throw new ConflictException({
          code: ErrorCode.SEAT_ALREADY_BOOKED,
          message: 'This seat is already booked.',
        });
      }
      throw new ConflictException({
        code: ErrorCode.INVALID_HOLD_TOKEN,
        message: 'Invalid hold token or seat is not currently held.',
      });
    }

    // 3. PostgreSQL ACID Transaction (Ultimate Defense-In-Depth Barrier)
    let booking: any;
    try {
      booking = await this.prisma.$transaction(async (tx) => {
        // Find the active reservation record
        const reservation = await tx.reservation.findFirst({
          where: {
            eventId,
            seatId,
            userId,
            holdToken: dto.holdToken,
          },
        });

        // Update reservation to CONFIRMED
        if (reservation) {
          await tx.reservation.update({
            where: { id: reservation.id },
            data: {
              status: 'CONFIRMED',
              confirmedAt: new Date(),
            },
          });
        }

        // Create the permanent Booking (UNIQUE constraint will prevent any race condition)
        const newBooking = await tx.booking.create({
          data: {
            eventId,
            seatId,
            userId,
            reservationId: reservation?.id || null,
            paymentReference: dto.paymentReference,
            amount: seat.basePrice,
            status: 'CONFIRMED',
            confirmedAt: new Date(),
          },
        });

        // Create Audit Log
        await tx.auditLog.create({
          data: {
            eventId,
            seatId,
            userId,
            eventType: 'SEAT_BOOKED',
            payload: {
              bookingId: newBooking.id,
              paymentReference: dto.paymentReference,
              amount: seat.basePrice,
            },
            requestId,
          },
        });

        return newBooking;
      });
    } catch (dbError: any) {
      this.logger.error(`Database confirmation transaction failed: ${dbError.message}`);
      // If unique constraint violation
      if (dbError.code === 'P2002' || dbError.message?.includes('unique_event_seat_booking')) {
        throw new ConflictException({
          code: ErrorCode.SEAT_ALREADY_BOOKED,
          message: 'Seat was already booked in a concurrent transaction.',
        });
      }
      throw dbError;
    }

    // 4. Broadcast Real-Time SEAT_BOOKED event
    await this.eventsGateway.broadcastSeatBooked({
      type: SocketEventType.SEAT_BOOKED,
      eventId,
      seatId,
      status: SeatStatus.CONFIRMED,
    });

    // 5. Trigger Async Email Notification via Redis Pub/Sub Queue
    await this.redisService.publishEvent('events:notifications', {
      type: 'BOOKING_CONFIRMED',
      bookingId: booking.id,
      eventId,
      seatId,
      userId,
      paymentReference: dto.paymentReference,
    });

    this.logger.log(
      JSON.stringify({
        event: 'SEAT_STATE_CHANGED',
        from: 'HELD',
        to: 'CONFIRMED',
        eventId,
        seatId,
        userId,
        bookingId: booking.id,
        paymentReference: dto.paymentReference,
        amount: Number(seat.basePrice),
        requestId,
      })
    );

    return {
      bookingId: booking.id,
      seatId,
      eventId,
      status: BookingStatus.CONFIRMED,
      paymentReference: booking.paymentReference,
      amount: Number(booking.amount),
      confirmedAt: booking.confirmedAt.toISOString(),
    };
  }

  async getUserBookings(userId: string): Promise<BookingSummaryDto[]> {
    const bookings = await this.prisma.booking.findMany({
      where: { userId },
      include: {
        event: { select: { name: true } },
        seat: { select: { section: true, rowNumber: true, seatNumber: true } },
      },
      orderBy: { confirmedAt: 'desc' },
    });

    return bookings.map((b) => ({
      id: b.id,
      eventId: b.eventId,
      eventName: b.event.name,
      seatId: b.seatId,
      seatLabel: `${b.seat.rowNumber}${b.seat.seatNumber.toString().padStart(2, '0')}`,
      section: b.seat.section as unknown as SeatSection,
      amount: Number(b.amount),
      paymentReference: b.paymentReference,
      status: b.status as unknown as BookingStatus,
      confirmedAt: b.confirmedAt.toISOString(),
    }));
  }
}
