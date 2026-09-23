import { SeatStatus, ReservationStatus, BookingStatus } from '@flash-reserve/shared-types';

describe('Seat State Machine Unit Tests', () => {
  type Transition = { from: SeatStatus; action: string; to: SeatStatus };

  const validTransitions: Transition[] = [
    { from: SeatStatus.AVAILABLE, action: 'HOLD_REQUEST', to: SeatStatus.HELD },
    { from: SeatStatus.HELD, action: 'CONFIRM_PAYMENT', to: SeatStatus.CONFIRMED },
    { from: SeatStatus.HELD, action: 'TTL_TIMEOUT', to: SeatStatus.AVAILABLE },
    { from: SeatStatus.HELD, action: 'USER_CANCEL', to: SeatStatus.AVAILABLE },
  ];

  const canTransition = (from: SeatStatus, action: string, to: SeatStatus): boolean => {
    return validTransitions.some(
      (t) => t.from === from && t.action === action && t.to === to
    );
  };

  it('should allow AVAILABLE -> HELD on hold request', () => {
    expect(canTransition(SeatStatus.AVAILABLE, 'HOLD_REQUEST', SeatStatus.HELD)).toBe(true);
  });

  it('should allow HELD -> CONFIRMED on payment confirmation', () => {
    expect(canTransition(SeatStatus.HELD, 'CONFIRM_PAYMENT', SeatStatus.CONFIRMED)).toBe(true);
  });

  it('should allow HELD -> AVAILABLE on timeout or cancellation', () => {
    expect(canTransition(SeatStatus.HELD, 'TTL_TIMEOUT', SeatStatus.AVAILABLE)).toBe(true);
    expect(canTransition(SeatStatus.HELD, 'USER_CANCEL', SeatStatus.AVAILABLE)).toBe(true);
  });

  it('should reject CONFIRMED -> AVAILABLE (Confirmed bookings are permanent)', () => {
    expect(canTransition(SeatStatus.CONFIRMED, 'TTL_TIMEOUT', SeatStatus.AVAILABLE)).toBe(false);
    expect(canTransition(SeatStatus.CONFIRMED, 'USER_CANCEL', SeatStatus.AVAILABLE)).toBe(false);
  });

  it('should reject AVAILABLE -> CONFIRMED without prior HELD state', () => {
    expect(canTransition(SeatStatus.AVAILABLE, 'CONFIRM_PAYMENT', SeatStatus.CONFIRMED)).toBe(false);
  });

  it('should reject direct HOLD on already CONFIRMED seat', () => {
    expect(canTransition(SeatStatus.CONFIRMED, 'HOLD_REQUEST', SeatStatus.HELD)).toBe(false);
  });
});
