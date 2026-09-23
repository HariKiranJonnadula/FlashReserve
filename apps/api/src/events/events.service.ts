import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { RedisService } from '../redis/redis.service';
import { EventDto, ErrorCode } from '@flash-reserve/shared-types';

@Injectable()
export class EventsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redisService: RedisService
  ) {}

  async findAll(): Promise<EventDto[]> {
    const events = await this.prisma.event.findMany({
      where: { status: 'ACTIVE' },
      include: {
        _count: {
          select: {
            seats: true,
            bookings: true,
          },
        },
      },
      orderBy: { eventDate: 'asc' },
    });

    return Promise.all(
      events.map(async (ev) => {
        const confirmedSeats = ev._count.bookings;
        // Count active holds from Redis ZSET
        const expiryKey = this.redisService.getHoldExpiryKey(ev.id);
        const heldCount = await this.redisService.getClient().zcard(expiryKey);
        const totalSeats = ev.totalSeats;
        const availableSeats = Math.max(0, totalSeats - confirmedSeats - heldCount);

        return {
          id: ev.id,
          name: ev.name,
          venue: ev.venue,
          category: ev.category || 'CONCERT',
          meta: (ev.meta as any) || null,
          eventDate: ev.eventDate.toISOString(),
          totalSeats,
          availableSeats,
          heldSeats: heldCount,
          confirmedSeats,
          status: ev.status,
          createdAt: ev.createdAt.toISOString(),
        };
      })
    );
  }

  async findOne(id: string): Promise<EventDto> {
    const ev = await this.prisma.event.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            seats: true,
            bookings: true,
          },
        },
      },
    });

    if (!ev) {
      throw new NotFoundException({
        code: ErrorCode.EVENT_NOT_FOUND,
        message: `Event with ID ${id} was not found.`,
      });
    }

    const confirmedSeats = ev._count.bookings;
    const expiryKey = this.redisService.getHoldExpiryKey(ev.id);
    const heldCount = await this.redisService.getClient().zcard(expiryKey);
    const totalSeats = ev.totalSeats;
    const availableSeats = Math.max(0, totalSeats - confirmedSeats - heldCount);

    return {
      id: ev.id,
      name: ev.name,
      venue: ev.venue,
      category: ev.category || 'CONCERT',
      meta: (ev.meta as any) || null,
      eventDate: ev.eventDate.toISOString(),
      totalSeats,
      availableSeats,
      heldSeats: heldCount,
      confirmedSeats,
      status: ev.status,
      createdAt: ev.createdAt.toISOString(),
    };
  }
}
