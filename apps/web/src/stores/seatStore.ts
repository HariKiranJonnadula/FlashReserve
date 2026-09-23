import { create } from 'zustand';
import api from '../services/api';
import { getSocket, subscribeToEvent, unsubscribeFromEvent } from '../websocket/socket';
import {
  SeatDto,
  SeatStatus,
  SocketEventType,
  SeatHeldSocketPayload,
  SeatReleasedSocketPayload,
  SeatBookedSocketPayload,
} from '@flash-reserve/shared-types';

export interface ActiveHold {
  seatId: string;
  eventId: string;
  holdToken: string;
  expiresAt: number; // Unix ms
  price: number;
  rowNumber: string;
  seatNumber: number;
  section: string;
}

interface SeatState {
  seats: SeatDto[];
  selectedSeatId: string | null;
  activeHold: ActiveHold | null;
  isLoading: boolean;
  error: string | null;
  currentEventId: string | null;

  fetchSeats: (eventId: string, currentUserId?: string) => Promise<void>;
  selectSeat: (seatId: string | null) => void;
  holdSeat: (eventId: string, seatId: string, currentUserId: string) => Promise<ActiveHold>;
  cancelHold: (eventId: string, seatId: string) => Promise<void>;
  setupSocketListeners: (eventId: string, currentUserId?: string) => () => void;
  clearActiveHold: () => void;
}

export const useSeatStore = create<SeatState>((set, get) => ({
  seats: [],
  selectedSeatId: null,
  activeHold: null,
  isLoading: false,
  error: null,
  currentEventId: null,

  selectSeat: (seatId: string | null) => set({ selectedSeatId: seatId }),

  clearActiveHold: () => set({ activeHold: null, selectedSeatId: null }),

  fetchSeats: async (eventId: string, currentUserId?: string) => {
    set({ isLoading: true, error: null, currentEventId: eventId });
    try {
      const res = await api.get(`/events/${eventId}/seats`);
      const seats: SeatDto[] = res.data;

      // Check if user already has an active hold
      const myHeldSeat = seats.find((s) => s.isHeldByMe || (currentUserId && s.heldByUserId === currentUserId && s.status === SeatStatus.HELD));
      let currentActiveHold = get().activeHold;

      if (myHeldSeat && !currentActiveHold && myHeldSeat.heldUntil) {
        currentActiveHold = {
          seatId: myHeldSeat.id,
          eventId: myHeldSeat.eventId,
          holdToken: localStorage.getItem(`hold_token_${myHeldSeat.id}`) || 'existing_token',
          expiresAt: new Date(myHeldSeat.heldUntil).getTime(),
          price: myHeldSeat.basePrice,
          rowNumber: myHeldSeat.rowNumber,
          seatNumber: myHeldSeat.seatNumber,
          section: myHeldSeat.section,
        };
      }

      set({ seats, activeHold: currentActiveHold, isLoading: false });
    } catch (err: any) {
      set({ error: err.message || 'Failed to load seats', isLoading: false });
    }
  },

  holdSeat: async (eventId: string, seatId: string, currentUserId: string) => {
    set({ isLoading: true, error: null });
    try {
      const res = await api.post(`/events/${eventId}/seats/${seatId}/hold`);
      const data = res.data;

      const targetSeat = get().seats.find((s) => s.id === seatId);

      const newHold: ActiveHold = {
        seatId: data.seatId,
        eventId: data.eventId,
        holdToken: data.holdToken,
        expiresAt: data.expiresAt,
        price: data.price,
        rowNumber: targetSeat?.rowNumber || 'A',
        seatNumber: targetSeat?.seatNumber || 1,
        section: targetSeat?.section || 'GENERAL',
      };

      // Save hold token to local storage
      localStorage.setItem(`hold_token_${seatId}`, data.holdToken);

      // Optimistically update seat status locally
      set((state) => ({
        activeHold: newHold,
        selectedSeatId: seatId,
        isLoading: false,
        seats: state.seats.map((s) =>
          s.id === seatId
            ? {
                ...s,
                status: SeatStatus.HELD,
                heldByUserId: currentUserId,
                isHeldByMe: true,
                heldUntil: new Date(data.expiresAt).toISOString(),
              }
            : s
        ),
      }));

      return newHold;
    } catch (err: any) {
      set({ error: err.message || 'Seat is no longer available', isLoading: false });
      throw err;
    }
  },

  cancelHold: async (eventId: string, seatId: string) => {
    const active = get().activeHold;
    try {
      await api.post(`/events/${eventId}/seats/${seatId}/cancel`, {
        holdToken: active?.holdToken,
      });

      localStorage.removeItem(`hold_token_${seatId}`);

      set((state) => ({
        activeHold: state.activeHold?.seatId === seatId ? null : state.activeHold,
        selectedSeatId: state.selectedSeatId === seatId ? null : state.selectedSeatId,
        seats: state.seats.map((s) =>
          s.id === seatId
            ? { ...s, status: SeatStatus.AVAILABLE, heldByUserId: null, isHeldByMe: false }
            : s
        ),
      }));
    } catch (err: any) {
      console.error('Failed to cancel hold:', err);
      throw err;
    }
  },

  setupSocketListeners: (eventId: string, currentUserId?: string) => {
    const socket = getSocket();
    subscribeToEvent(eventId);

    const onSeatHeld = (payload: SeatHeldSocketPayload) => {
      if (payload.eventId !== eventId) return;

      const isMe = !!(currentUserId && payload.userId === currentUserId);
      set((state) => ({
        seats: state.seats.map((s) =>
          s.id === payload.seatId
            ? {
                ...s,
                status: SeatStatus.HELD,
                heldByUserId: payload.userId,
                isHeldByMe: isMe,
                heldUntil: new Date(payload.expiresAt).toISOString(),
              }
            : s
        ),
      }));
    };

    const onSeatReleased = (payload: SeatReleasedSocketPayload) => {
      if (payload.eventId !== eventId) return;

      set((state) => {
        const isCurrentActiveHold = state.activeHold?.seatId === payload.seatId;
        return {
          activeHold: isCurrentActiveHold ? null : state.activeHold,
          selectedSeatId: state.selectedSeatId === payload.seatId ? null : state.selectedSeatId,
          seats: state.seats.map((s) =>
            s.id === payload.seatId
              ? {
                  ...s,
                  status: SeatStatus.AVAILABLE,
                  heldByUserId: null,
                  isHeldByMe: false,
                  heldUntil: null,
                }
              : s
          ),
        };
      });
    };

    const onSeatBooked = (payload: SeatBookedSocketPayload) => {
      if (payload.eventId !== eventId) return;

      set((state) => ({
        activeHold: state.activeHold?.seatId === payload.seatId ? null : state.activeHold,
        selectedSeatId: state.selectedSeatId === payload.seatId ? null : state.selectedSeatId,
        seats: state.seats.map((s) =>
          s.id === payload.seatId
            ? {
                ...s,
                status: SeatStatus.CONFIRMED,
                heldByUserId: null,
                isHeldByMe: false,
              }
            : s
        ),
      }));
    };

    socket.on(SocketEventType.SEAT_HELD, onSeatHeld);
    socket.on(SocketEventType.SEAT_RELEASED, onSeatReleased);
    socket.on(SocketEventType.SEAT_BOOKED, onSeatBooked);

    // Return cleanup function
    return () => {
      unsubscribeFromEvent(eventId);
      socket.off(SocketEventType.SEAT_HELD, onSeatHeld);
      socket.off(SocketEventType.SEAT_RELEASED, onSeatReleased);
      socket.off(SocketEventType.SEAT_BOOKED, onSeatBooked);
    };
  },
}));
