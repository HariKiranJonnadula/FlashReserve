import {
  Injectable,
  CanActivate,
  ExecutionContext,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { RedisService } from '../redis/redis.service';
import { RATE_LIMIT_KEY, RateLimitOptions } from './rate-limit.decorator';
import { ErrorCode } from '@flash-reserve/shared-types';
import { ExtendedRequest } from '../common/middleware/request-id.middleware';

@Injectable()
export class RateLimitGuard implements CanActivate {
  private readonly logger = new Logger(RateLimitGuard.name);

  constructor(
    private readonly reflector: Reflector,
    private readonly redisService: RedisService,
    private readonly configService: ConfigService
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const options = this.reflector.getAllAndOverride<RateLimitOptions>(
      RATE_LIMIT_KEY,
      [context.getHandler(), context.getClass()]
    );

    const defaultWindowMs =
      (this.configService.get<number>('rateLimit.windowSeconds') || 60) * 1000;
    const defaultMax =
      this.configService.get<number>('rateLimit.maxRequests') || 100;

    const windowMs = options?.windowMs || defaultWindowMs;
    const maxRequests = options?.max || defaultMax;
    const prefix = options?.keyPrefix || 'general';

    const req = context.switchToHttp().getRequest<ExtendedRequest>();
    const res = context.switchToHttp().getResponse();

    const userId = (req as any).user?.id || req.ip || 'anonymous';
    const rateLimitKey = `${prefix}:${userId}`;
    const requestId = req.requestId || 'req';

    try {
      const result = await this.redisService.checkRateLimit(
        rateLimitKey,
        windowMs,
        maxRequests,
        requestId
      );

      res.setHeader('X-RateLimit-Limit', maxRequests.toString());
      res.setHeader('X-RateLimit-Remaining', Math.max(0, result.remaining).toString());

      if (!result.allowed) {
        res.setHeader('Retry-After', result.retryAfterSeconds.toString());
        this.logger.warn(`Rate limit exceeded for [${rateLimitKey}] on ${req.method} ${req.url}`);
        throw new HttpException(
          {
            code: ErrorCode.RATE_LIMIT_EXCEEDED,
            message: `Too many requests. Please try again after ${result.retryAfterSeconds} seconds.`,
            retryAfter: result.retryAfterSeconds,
          },
          HttpStatus.TOO_MANY_REQUESTS
        );
      }

      return true;
    } catch (err) {
      if (err instanceof HttpException) {
        throw err;
      }
      this.logger.error(`Rate limiter check failed: ${err.message}`);
      // Fail-open or return true if Redis error during rate limit check
      return true;
    }
  }
}
