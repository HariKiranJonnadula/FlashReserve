import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable, of } from 'rxjs';
import { tap } from 'rxjs/operators';
import { Response } from 'express';
import { IdempotencyService } from './idempotency.service';
import { ExtendedRequest } from '../common/middleware/request-id.middleware';

@Injectable()
export class IdempotencyInterceptor implements NestInterceptor {
  constructor(private readonly idempotencyService: IdempotencyService) {}

  async intercept(context: ExecutionContext, next: CallHandler): Promise<Observable<any>> {
    const http = context.switchToHttp();
    const req = http.getRequest<ExtendedRequest>();
    const res = http.getResponse<Response>();

    const idempotencyKey = (req.headers['idempotency-key'] as string) || req.body?.idempotencyKey;

    if (!idempotencyKey || req.method === 'GET') {
      return next.handle();
    }

    const userId = (req as any).user?.id || null;
    const endpoint = `${req.method} ${req.originalUrl || req.url}`;
    const requestHash = this.idempotencyService.generateHash(req.body);

    const cached = await this.idempotencyService.getCachedResponse(
      idempotencyKey,
      userId,
      endpoint,
      requestHash
    );

    if (cached) {
      res.setHeader('X-Cache-Lookup', 'HIT');
      res.setHeader('X-Idempotent-Replay', 'true');
      res.status(cached.statusCode);
      return of(cached.responseBody);
    }

    return next.handle().pipe(
      tap(async (responseBody) => {
        const statusCode = res.statusCode || 200;
        await this.idempotencyService.saveResponse(
          idempotencyKey,
          userId,
          endpoint,
          requestHash,
          responseBody,
          statusCode
        );
      })
    );
  }
}
