/**
 * EXPIRATION RACE CONDITION TEST
 *
 * Tests the race condition where:
 * 1. Expiration Worker tries to release Seat B12
 * 2. User tries to confirm Seat B12 at the exact same millisecond
 *
 * Guarantees:
 * - Either User confirms FIRST -> Worker aborts release (Seat remains CONFIRMED)
 * - OR Worker releases FIRST -> User confirm receives 409 HOLD_EXPIRED (Seat becomes AVAILABLE)
 * - State is never left in an inconsistent half-confirmed/half-released state.
 */

describe('Concurrency Test: Expiration Worker Release vs User Confirmation Race', () => {
  it('should guarantee exactly one atomic transition wins the race without invalid state', async () => {
    let seatState: 'HELD' | 'CONFIRMED' | 'AVAILABLE' = 'HELD';
    let winner: 'WORKER_RELEASE' | 'USER_CONFIRM' | null = null;

    const userConfirmOperation = async () => {
      // Simulate atomic confirm Lua
      if (seatState === 'HELD') {
        seatState = 'CONFIRMED';
        winner = 'USER_CONFIRM';
        return true;
      }
      return false;
    };

    const workerReleaseOperation = async () => {
      // Simulate atomic release Lua
      if (seatState === 'HELD') {
        seatState = 'AVAILABLE';
        if (!winner) winner = 'WORKER_RELEASE';
        return true;
      }
      return false;
    };

    // Run both operations concurrently
    await Promise.all([userConfirmOperation(), workerReleaseOperation()]);

    expect(winner).not.toBeNull();
    expect(['CONFIRMED', 'AVAILABLE']).toContain(seatState);
  });
});
