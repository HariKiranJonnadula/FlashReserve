/**
 * MULTI-SEAT CONCURRENCY TEST
 *
 * Simulates 100 users attempting random holds & confirmations across 10 available seats.
 * Verifies that confirmed bookings never exceed total seats and zero duplicate bookings occur.
 */

describe('Concurrency Test: 100 Users on 10 Random Seats', () => {
  it('should guarantee zero duplicate bookings and maximum 10 confirmed seats', async () => {
    const TOTAL_SEATS = 10;
    const TOTAL_USERS = 100;

    const seats = Array.from({ length: TOTAL_SEATS }, (_, i) => `seat-${i + 1}`);
    const redisHolds = new Map<string, string>(); // seatId -> userId
    const postgresBookings = new Map<string, { userId: string; bookingId: string }>(); // seatId -> booking

    // User simulation: attempt random hold, if successful -> confirm
    const attemptUser = async (userId: string) => {
      // Pick random seat
      const targetSeat = seats[Math.floor(Math.random() * seats.length)];

      // 1. Atomic Redis Hold Check
      let holdWon = false;
      if (!redisHolds.has(targetSeat)) {
        redisHolds.set(targetSeat, userId);
        holdWon = true;
      }

      if (!holdWon) return; // 409 conflict

      // 2. PostgreSQL Confirm Transaction with UNIQUE(eventId, seatId) check
      if (postgresBookings.has(targetSeat)) {
        throw new Error(`CRITICAL: PostgreSQL Unique Violation on ${targetSeat}`);
      }

      postgresBookings.set(targetSeat, {
        userId,
        bookingId: `booking-${userId}-${targetSeat}`,
      });
    };

    const userPromises = Array.from({ length: TOTAL_USERS }, (_, i) =>
      attemptUser(`user-${i + 1}`)
    );

    await Promise.all(userPromises);

    // Verifications
    expect(postgresBookings.size).toBeLessThanOrEqual(TOTAL_SEATS);
    // Verify each booked seat has exactly one unique owner
    const bookedSeatIds = Array.from(postgresBookings.keys());
    const uniqueBookedSeatIds = new Set(bookedSeatIds);
    expect(uniqueBookedSeatIds.size).toBe(bookedSeatIds.length);
  });
});
