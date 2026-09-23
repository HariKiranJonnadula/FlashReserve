import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  Logger,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { ExtendedRequest } from '../middleware/request-id.middleware';
import { ClusterService } from '../../cluster/cluster.service';

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger('HTTP');

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest<ExtendedRequest>();
    const { method, url, body, params, user } = request as any;
    const requestId = request.requestId || 'unknown';
    const startTime = Date.now();

    // Record incoming external request for live HPA autoscaling
    if (url && !url.includes('/cluster/scaling-state') && !url.includes('/metrics')) {
      ClusterService.recordIncomingHit();
    }

    return next.handle().pipe(
      tap({
        next: (data) => {
          const durationMs = Date.now() - startTime;
          const logPayload = {
            level: 'info',
            type: 'http_access',
            requestId,
            userId: user?.id || 'anonymous',
            method,
            url,
            eventId: params?.eventId || body?.eventId,
            seatId: params?.seatId || body?.seatId,
            durationMs,
            status: 'SUCCESS',
            timestamp: new Date().toISOString(),
          };
          this.logger.log(JSON.stringify(logPayload));
        },
        error: (err) => {
          const durationMs = Date.now() - startTime;
          const logPayload = {
            level: 'error',
            type: 'http_access',
            requestId,
            userId: user?.id || 'anonymous',
            method,
            url,
            eventId: params?.eventId || body?.eventId,
            seatId: params?.seatId || body?.seatId,
            durationMs,
            status: 'ERROR',
            errorMessage: err.message,
            timestamp: new Date().toISOString(),
          };
          this.logger.warn(JSON.stringify(logPayload));
        },
      })
    );
  }
}
