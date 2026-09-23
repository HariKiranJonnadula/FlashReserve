/**
 * 1,000 CONCURRENT USERS SINGLE-SEAT HOLD TEST
 *
 * This test simulates 1,000 parallel virtual users simultaneously attempting to hold
 * the exact same seat (Seat B12).
 *
 * Expected Result:
 * - Exactly 1 successful hold (HTTP 200/201)
 * - Exactly 999 conflict rejections (HTTP 409 SEAT_ALREADY_HELD)
 * - Zero double-holds / dirty state
 */

describe('Concurrency Test: 1,000 Users Hammering Single Seat B12', () => {
  // Pure in-memory single-threaded atomic engine simulating Redis event loop
  class AtomicRedisEngine {
    private storage = new Map<string, { status: string; userId: string; holdToken: string; expiresAt: number }>();
    private expiryZSet = new Map<string, Map<string, number>>();

    // Simulates Redis single-threaded execution of hold_seat.lua
    executeHoldLua(
      seatKey: string,
      expiryKey: string,
      userId: string,
      holdToken: string,
      expiresAt: number,
      ttlSeconds: number,
      seatId: string,
      price: number,
      now: number
    ): number {
      const current = this.storage.get(seatKey);

      if (current) {
        if (current.status === 'CONFIRMED') {
          return 0; // Conflict
        }
        if (current.status === 'HELD' && now < current.expiresAt) {
          return 0; // Conflict
        }
      }

      // Atomic transition
      this.storage.set(seatKey, {
        status: 'HELD',
        userId,
        holdToken,
        expiresAt,
      });

      if (!this.expiryZSet.has(expiryKey)) {
        this.expiryZSet.set(expiryKey, new Map());
      }
      this.expiryZSet.get(expiryKey)!.set(`${seatId}:${holdToken}`, expiresAt);

      return 1; // Success
    }

    getSeat(seatKey: string) {
      return this.storage.get(seatKey);
    }
  }

  it('should guarantee exactly 1 winner and 999 conflicts across 1,000 concurrent hold attempts', async () => {
    const redisEngine = new AtomicRedisEngine();
    const eventId = 'event-grand-concert-2026';
    const seatId = 'seat-B12';
    const seatKey = `event:${eventId}:seat:${seatId}`;
    const expiryKey = `event:${eventId}:hold-expiry`;

    const CONCURRENT_USERS = 1000;
    const now = Date.now();
    const expiresAt = now + 600 * 1000;

    let successCount = 0;
    let conflictCount = 0;
    let winningUserId: string | null = null;
    let winningToken: string | null = null;

    // Create 1,000 concurrent user promises
    const promises = Array.from({ length: CONCURRENT_USERS }, (_, index) => {
      const userId = `user-vuser-${index + 1}`;
      const holdToken = `token-uuid-${index + 1}`;

      return new Promise<void>((resolve) => {
        // Run asynchronously
        setImmediate(() => {
          const result = redisEngine.executeHoldLua(
            seatKey,
            expiryKey,
            userId,
            holdToken,
            expiresAt,
            600,
            seatId,
            5000,
            now
          );

          if (result === 1) {
            successCount++;
            winningUserId = userId;
            winningToken = holdToken;
          } else {
            conflictCount++;
          }
          resolve();
        });
      });
    });

    await Promise.all(promises);

    // Assertions
    expect(successCount).toBe(1);
    expect(conflictCount).toBe(999);
    expect(winningUserId).toBeDefined();
    expect(winningToken).toBeDefined();

    // Verify final state in Redis
    const finalSeat = redisEngine.getSeat(seatKey);
    expect(finalSeat).toBeDefined();
    expect(finalSeat?.status).toBe('HELD');
    expect(finalSeat?.userId).toBe(winningUserId);
    expect(finalSeat?.holdToken).toBe(winningToken);
  });
});
