import { redis, pubRedis } from '../redis';
import { prisma } from '../database';
import { SocketEventType, SeatStatus } from '@flash-reserve/shared-types';

export const REDIS_EVENTS_CHANNEL = 'events:broadcast';
export const SEAT_EXPIRY_QUEUE = 'seat_expiry_queue';

export class ExpiryWorker {
  private isRunning = false;
  private pollTimer: NodeJS.Timeout | null = null;
  private readonly pollIntervalMs = 5000; // 5-second polling cycle matching Technical Specification

  async start() {
    this.isRunning = true;
    console.log(`⏰ Autonomous Seat Expiry Worker started — polling Redis '${SEAT_EXPIRY_QUEUE}' every ${this.pollIntervalMs / 1000}s...`);
    this.loop();
  }

  stop() {
    this.isRunning = false;
    if (this.pollTimer) {
      clearTimeout(this.pollTimer);
      this.pollTimer = null;
    }
    console.log('🛑 Expiry Worker stopped');
  }

  private async loop() {
    if (!this.isRunning) return;

    try {
      await this.processExpiredHolds();
    } catch (error) {
      console.error('❌ Error in expiration worker cycle:', error.message);
    } finally {
      if (this.isRunning) {
        this.pollTimer = setTimeout(() => this.loop(), this.pollIntervalMs);
      }
    }
  }

  /**
   * Autonomous Seat Expiration Worker Logic:
   * 1. Scanning Logic:
   *    Poll Redis seat_expiry_queue every 5 seconds using:
   *    ZRANGEBYSCORE seat_expiry_queue 0 <current_epoch_timestamp> LIMIT 0 50
   * 2. Atomic Release & Reversion:
   *    For each expired seatId, execute a Prisma transaction:
   *    - Check if status === 'HELD' and heldUntil <= NOW()
   *    - Revert status = 'AVAILABLE', heldBy = null, heldUntil = null
   *    - Remove processed entries from Redis: ZREM seat_expiry_queue <seatId>
   * 3. Real-Time Notification:
   *    Emit a SEAT_RELEASED event via Redis Pub/Sub so API instances
   *    broadcast the release to all active React clients via EventsGateway.
   */
  private async processExpiredHolds() {
    const currentEpochSec = Math.floor(Date.now() / 1000);
    const now = new Date();

    // 1. Scanning: Query up to 50 expired entries from Redis sorted set
    const expiredSeatIds: string[] = await redis.zrangebyscore(
      SEAT_EXPIRY_QUEUE,
      0,
      currentEpochSec,
      'LIMIT',
      0,
      50
    );

    if (expiredSeatIds.length > 0) {
      console.log(`🔍 Found ${expiredSeatIds.length} expired hold(s) in '${SEAT_EXPIRY_QUEUE}'. Processing reversion...`);

      for (const seatId of expiredSeatIds) {
        try {
          // 2. Atomic Release & Reversion via Prisma Transaction
          const updated = await prisma.$transaction(async (tx) => {
            const seat = await tx.seat.findUnique({
              where: { id: seatId },
            });

            if (!seat || seat.status !== 'HELD' || (seat.heldUntil && seat.heldUntil > now)) {
              return null;
            }

            const revertedSeat = await tx.seat.update({
              where: { id: seatId },
              data: {
                status: 'AVAILABLE',
                heldBy: null,
                heldUntil: null,
              },
            });

            // Mark any active reservation as EXPIRED
            await tx.reservation.updateMany({
              where: {
                seatId,
                status: 'HELD',
              },
              data: {
                status: 'EXPIRED',
              },
            });

            // Log to audit trail
            await tx.auditLog.create({
              data: {
                eventId: seat.eventId,
                seatId,
                eventType: 'SEAT_RELEASED',
                payload: { reason: 'HOLD_EXPIRED_5S_SWEEP', previousHeldBy: seat.heldBy },
                requestId: 'worker-auto-expiry',
              },
            });

            return revertedSeat;
          });

          // Remove processed entry from Redis Sorted Set
          await redis.zrem(SEAT_EXPIRY_QUEUE, seatId);

          if (updated) {
            console.log(
              `♻️ Successfully reverted expired hold: Seat [${seatId}], Row ${updated.rowNumber} Seat ${updated.seatNumber} -> AVAILABLE`
            );

            // Clear cached Redis seat hash if present
            const seatKey = `event:${updated.eventId}:seat:${seatId}`;
            await redis.del(seatKey);

            // 3. Real-Time Notification via Redis Pub/Sub
            const payload = {
              type: SocketEventType.SEAT_RELEASED,
              eventId: updated.eventId,
              seatId,
              status: SeatStatus.AVAILABLE,
            };
            await pubRedis.publish(REDIS_EVENTS_CHANNEL, JSON.stringify(payload));
          }
        } catch (err) {
          console.error(`❌ Failed to revert expired seat hold [${seatId}]:`, err.message);
          // Purge invalid entry so queue does not stall
          await redis.zrem(SEAT_EXPIRY_QUEUE, seatId);
        }
      }
    }

    // 4. Also scan any legacy event-scoped hold expiry sets
    try {
      const keys = await redis.keys('event:*:hold-expiry');
      const nowMs = Date.now();
      for (const expiryKey of keys) {
        const expiredMembers: string[] = await redis.zrangebyscore(
          expiryKey,
          '-inf',
          nowMs.toString(),
          'LIMIT',
          0,
          25
        );
        for (const member of expiredMembers) {
          const [seatId, holdToken] = member.split(':');
          if (seatId) {
            await redis.zrem(expiryKey, member);
            await prisma.seat.updateMany({
              where: { id: seatId, status: 'HELD' },
              data: { status: 'AVAILABLE', heldBy: null, heldUntil: null },
            });
          }
        }
      }
    } catch {
      // ignore
    }
  }
}
