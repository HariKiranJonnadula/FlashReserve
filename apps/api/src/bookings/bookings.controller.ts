import {
  Controller,
  Post,
  Get,
  Param,
  Body,
  UseGuards,
  UseInterceptors,
  Req,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiHeader } from '@nestjs/swagger';
import { BookingsService } from './bookings.service';
import { ConfirmBookingRequestDto } from '@flash-reserve/shared-types';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { RateLimit } from '../rate-limit/rate-limit.decorator';
import { RateLimitGuard } from '../rate-limit/rate-limit.guard';
import { IdempotencyInterceptor } from '../idempotency/idempotency.interceptor';
import { ExtendedRequest } from '../common/middleware/request-id.middleware';

@ApiTags('Bookings')
@Controller('api/v1')
export class BookingsController {
  constructor(private readonly bookingsService: BookingsService) {}

  @Post('events/:eventId/seats/:seatId/confirm')
  @UseGuards(JwtAuthGuard, RateLimitGuard)
  @UseInterceptors(IdempotencyInterceptor)
  @RateLimit({ max: 5, windowMs: 60000, keyPrefix: 'seat_confirm' })
  @ApiBearerAuth()
  @ApiHeader({
    name: 'Idempotency-Key',
    required: false,
    description: 'Unique UUID to guarantee idempotent execution for retries',
  })
  @ApiOperation({ summary: 'Confirm a held seat into a permanent booking' })
  @ApiResponse({ status: 200, description: 'Booking confirmed successfully' })
  @ApiResponse({ status: 403, description: 'Hold belongs to another user' })
  @ApiResponse({ status: 409, description: 'Hold expired or seat already booked' })
  async confirmBooking(
    @Param('eventId') eventId: string,
    @Param('seatId') seatId: string,
    @CurrentUser('id') userId: string,
    @Body() dto: ConfirmBookingRequestDto,
    @Req() req: ExtendedRequest
  ) {
    return this.bookingsService.confirmBooking(eventId, seatId, userId, dto, req.requestId);
  }

  @Get('users/me/bookings')
  @UseGuards(JwtAuthGuard, RateLimitGuard)
  @RateLimit({ max: 60, windowMs: 60000, keyPrefix: 'user_bookings' })
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get current user confirmed booking history' })
  @ApiResponse({ status: 200, description: 'Bookings retrieved' })
  async getMyBookings(@CurrentUser('id') userId: string) {
    return this.bookingsService.getUserBookings(userId);
  }
}
