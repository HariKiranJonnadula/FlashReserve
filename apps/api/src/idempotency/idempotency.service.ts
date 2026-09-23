import { Injectable, Logger, ConflictException } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import * as crypto from 'crypto';
import { ErrorCode } from '@flash-reserve/shared-types';

@Injectable()
export class IdempotencyService {
  private readonly logger = new Logger(IdempotencyService.name);

  constructor(private readonly prisma: PrismaService) {}

  generateHash(body: any): string {
    const serialized = JSON.stringify(body || {});
    return crypto.createHash('sha256').update(serialized).digest('hex');
  }

  async getCachedResponse(
    key: string,
    userId: string | null,
    endpoint: string,
    requestHash: string
  ): Promise<{ responseBody: any; statusCode: number } | null> {
    const record = await this.prisma.idempotencyKey.findUnique({
      where: { key },
    });

    if (!record) {
      return null;
    }

    // Validate hash integrity
    if (record.requestHash !== requestHash || record.endpoint !== endpoint) {
      this.logger.warn(`Idempotency key collision with different payload: ${key}`);
      throw new ConflictException({
        code: ErrorCode.DUPLICATE_REQUEST,
        message: 'Idempotency key has already been used for a different request payload.',
      });
    }

    // Check expiration (24h default)
    if (record.expiresAt < new Date()) {
      return null;
    }

    return {
      responseBody: record.responseBody,
      statusCode: record.statusCode,
    };
  }

  async saveResponse(
    key: string,
    userId: string | null,
    endpoint: string,
    requestHash: string,
    responseBody: any,
    statusCode: number
  ): Promise<void> {
    try {
      const expiresAt = new Date();
      expiresAt.setHours(expiresAt.getHours() + 24);

      await this.prisma.idempotencyKey.upsert({
        where: { key },
        update: {
          responseBody,
          statusCode,
        },
        create: {
          key,
          userId: userId || undefined,
          endpoint,
          requestHash,
          responseBody,
          statusCode,
          expiresAt,
        },
      });
    } catch (err) {
      this.logger.error(`Failed to save idempotency key [${key}]: ${err.message}`);
    }
  }
}
