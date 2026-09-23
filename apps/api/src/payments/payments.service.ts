import { Injectable, BadRequestException, Logger } from '@nestjs/common';
import {
  SimulatePaymentRequestDto,
  SimulatePaymentResponseDto,
  ErrorCode,
} from '@flash-reserve/shared-types';
import { v4 as uuidv4 } from 'uuid';

@Injectable()
export class PaymentsService {
  private readonly logger = new Logger(PaymentsService.name);

  async simulatePayment(
    dto: SimulatePaymentRequestDto,
    userId: string
  ): Promise<SimulatePaymentResponseDto> {
    if (dto.result === 'FAILED') {
      this.logger.warn(`Simulated payment declined for user ${userId} with token ${dto.holdToken}`);
      throw new BadRequestException({
        code: ErrorCode.PAYMENT_FAILED,
        message: 'Payment simulation declined: Card declined or insufficient funds.',
      });
    }

    const paymentReference = `PAY-${Date.now()}-${uuidv4().substring(0, 8).toUpperCase()}`;

    this.logger.log(
      `Payment simulation succeeded: ${paymentReference} for user ${userId}`
    );

    return {
      paymentReference,
      status: 'SUCCESS',
      message: 'Payment processed successfully.',
      amount: 0, // Server will resolve final amount from seat base price
    };
  }
}
