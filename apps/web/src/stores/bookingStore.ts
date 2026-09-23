import { create } from 'zustand';
import api from '../services/api';
import { ConfirmBookingResponseDto } from '@flash-reserve/shared-types';

interface BookingState {
  isProcessing: boolean;
  paymentReference: string | null;
  confirmedBooking: ConfirmBookingResponseDto | null;
  error: string | null;

  simulatePayment: (holdToken: string, result: 'SUCCESS' | 'FAILED') => Promise<string>;
  confirmBooking: (
    eventId: string,
    seatId: string,
    holdToken: string,
    paymentReference: string,
    idempotencyKey?: string
  ) => Promise<ConfirmBookingResponseDto>;
  clearBooking: () => void;
}

export const useBookingStore = create<BookingState>((set) => ({
  isProcessing: false,
  paymentReference: null,
  confirmedBooking: null,
  error: null,

  clearBooking: () => set({ isProcessing: false, paymentReference: null, confirmedBooking: null, error: null }),

  simulatePayment: async (holdToken: string, result: 'SUCCESS' | 'FAILED') => {
    set({ isProcessing: true, error: null });
    try {
      const res = await api.post('/payments/simulate', { holdToken, result });
      const ref = res.data.paymentReference;
      set({ paymentReference: ref, isProcessing: false });
      return ref;
    } catch (err: any) {
      set({ error: err.message || 'Payment simulation failed', isProcessing: false });
      throw err;
    }
  },

  confirmBooking: async (
    eventId: string,
    seatId: string,
    holdToken: string,
    paymentReference: string,
    idempotencyKey?: string
  ) => {
    set({ isProcessing: true, error: null });
    try {
      const headers: Record<string, string> = {};
      if (idempotencyKey) {
        headers['Idempotency-Key'] = idempotencyKey;
      }

      const res = await api.post(
        `/events/${eventId}/seats/${seatId}/confirm`,
        { holdToken, paymentReference },
        { headers }
      );

      const booking: ConfirmBookingResponseDto = res.data;
      set({ confirmedBooking: booking, isProcessing: false });
      return booking;
    } catch (err: any) {
      set({ error: err.message || 'Failed to confirm booking', isProcessing: false });
      throw err;
    }
  },
}));
