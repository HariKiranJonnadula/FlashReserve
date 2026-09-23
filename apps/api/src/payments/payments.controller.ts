import { Controller, Post, Body, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { PaymentsService } from './payments.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { RateLimit } from '../rate-limit/rate-limit.decorator';
import { RateLimitGuard } from '../rate-limit/rate-limit.guard';

@ApiTags('Payments')
@Controller('api/v1/payments')
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @Post('simulate')
  @UseGuards(JwtAuthGuard, RateLimitGuard)
  @RateLimit({ max: 30, windowMs: 60000, keyPrefix: 'payment_sim' })
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Simulate payment processing (SUCCESS or FAILED)' })
  @ApiResponse({ status: 200, description: 'Payment simulation result' })
  async simulatePayment(
    @Body() dto: { holdToken: string; result: 'SUCCESS' | 'FAILED'; cardLastFour?: string },
    @CurrentUser('id') userId: string
  ) {
    return this.paymentsService.simulatePayment(dto, userId);
  }
}
