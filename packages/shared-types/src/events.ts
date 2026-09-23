import { SocketEventType, SeatStatus } from './enums';

export interface SeatHeldSocketPayload {
  type: SocketEventType.SEAT_HELD;
  eventId: string;
  seatId: string;
  userId: string;
  expiresAt: number; // Unix ms
  status: SeatStatus.HELD;
}

export interface SeatReleasedSocketPayload {
  type: SocketEventType.SEAT_RELEASED;
  eventId: string;
  seatId: string;
  status: SeatStatus.AVAILABLE;
}

export interface SeatBookedSocketPayload {
  type: SocketEventType.SEAT_BOOKED;
  eventId: string;
  seatId: string;
  status: SeatStatus.CONFIRMED;
}

export interface TimerSyncSocketPayload {
  type: SocketEventType.TIMER_SYNC;
  serverTime: number; // Unix ms
}

export type SocketEventPayload =
  | SeatHeldSocketPayload
  | SeatReleasedSocketPayload
  | SeatBookedSocketPayload
  | TimerSyncSocketPayload;
