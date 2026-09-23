import {
  Controller,
  Post,
  Get,
  Param,
  Body,
  UseGuards,
  Req,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiHeader } from '@nestjs/swagger';
import { ReservationsService } from './reservations.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { RateLimit } from '../rate-limit/rate-limit.decorator';
import { RateLimitGuard } from '../rate-limit/rate-limit.guard';
import { ExtendedRequest } from '../common/middleware/request-id.middleware';

@ApiTags('Reservations')
@Controller('api/v1')
export class ReservationsController {
  constructor(private readonly reservationsService: ReservationsService) {}

  @Post('events/:eventId/seats/:seatId/hold')
  @UseGuards(JwtAuthGuard, RateLimitGuard)
  @RateLimit({ max: 10, windowMs: 60000, keyPrefix: 'seat_hold' })
  @ApiBearerAuth()
  @ApiHeader({ name: 'Idempotency-Key', required: false })
  @ApiOperation({ summary: 'Atomically hold a seat for 10 minutes (600 seconds)' })
  @ApiResponse({ status: 201, description: 'Seat held successfully' })
  @ApiResponse({ status: 409, description: 'Seat already held or booked' })
  async holdSeat(
    @Param('eventId') eventId: string,
    @Param('seatId') seatId: string,
    @CurrentUser('id') userId: string,
    @Req() req: ExtendedRequest
  ) {
    return this.reservationsService.holdSeat(eventId, seatId, userId, req.requestId);
  }

  @Post('events/:eventId/seats/:seatId/cancel')
  @UseGuards(JwtAuthGuard, RateLimitGuard)
  @RateLimit({ max: 20, windowMs: 60000, keyPrefix: 'seat_cancel' })
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Cancel hold on a seat and release back to AVAILABLE' })
  @ApiResponse({ status: 200, description: 'Hold cancelled' })
  async cancelHold(
    @Param('eventId') eventId: string,
    @Param('seatId') seatId: string,
    @CurrentUser('id') userId: string,
    @Body('holdToken') holdToken: string | undefined,
    @Req() req: ExtendedRequest
  ) {
    return this.reservationsService.cancelHold(eventId, seatId, userId, holdToken, req.requestId);
  }

  @Get('users/me/reservations')
  @UseGuards(JwtAuthGuard, RateLimitGuard)
  @RateLimit({ max: 60, windowMs: 60000, keyPrefix: 'user_reservations' })
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get current user reservation history' })
  @ApiResponse({ status: 200, description: 'Reservations retrieved' })
  async getMyReservations(@CurrentUser('id') userId: string) {
    return this.reservationsService.getUserReservations(userId);
  }
}
