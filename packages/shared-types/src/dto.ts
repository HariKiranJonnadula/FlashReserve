import { SeatSection, SeatStatus, ReservationStatus, BookingStatus, ErrorCode } from './enums';

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: {
    code: ErrorCode | string;
    message: string;
    details?: any;
  };
  requestId: string;
  timestamp: string;
}

export interface UserDto {
  id: string;
  email: string;
  fullName: string;
  role: string;
  createdAt: string;
}

export interface EventDto {
  id: string;
  name: string;
  venue: string;
  category?: string;
  meta?: Record<string, any> | null;
  eventDate: string;
  totalSeats: number;
  availableSeats: number;
  heldSeats: number;
  confirmedSeats: number;
  status: string;
  createdAt: string;
}

export interface SeatDto {
  id: string;
  eventId: string;
  section: SeatSection;
  rowNumber: string;
  seatNumber: number;
  basePrice: number;
  status: SeatStatus;
  heldByUserId?: string | null;
  heldUntil?: string | null;
  isHeldByMe?: boolean;
}

export interface HoldSeatRequestDto {
  idempotencyKey?: string;
}

export interface HoldSeatResponseDto {
  seatId: string;
  eventId: string;
  holdToken: string;
  expiresAt: number; // UNIX epoch timestamp in milliseconds
  remainingSeconds: number;
  price: number;
}

export interface ConfirmBookingRequestDto {
  holdToken: string;
  paymentReference: string;
}

export interface ConfirmBookingResponseDto {
  bookingId: string;
  seatId: string;
  eventId: string;
  status: BookingStatus;
  paymentReference: string;
  amount: number;
  confirmedAt: string;
}

export interface SimulatePaymentRequestDto {
  holdToken: string;
  result: 'SUCCESS' | 'FAILED';
  cardLastFour?: string;
}

export interface SimulatePaymentResponseDto {
  paymentReference: string;
  status: 'SUCCESS' | 'FAILED';
  message: string;
  amount: number;
}

export interface ReservationSummaryDto {
  id: string;
  eventId: string;
  eventName: string;
  seatId: string;
  seatLabel: string;
  section: SeatSection;
  status: ReservationStatus;
  expiresAt: string;
  createdAt: string;
}

export interface BookingSummaryDto {
  id: string;
  eventId: string;
  eventName: string;
  seatId: string;
  seatLabel: string;
  section: SeatSection;
  amount: number;
  paymentReference: string;
  status: BookingStatus;
  confirmedAt: string;
}
