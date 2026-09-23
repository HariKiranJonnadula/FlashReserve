import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { ExtendedRequest } from '../middleware/request-id.middleware';

export interface Response<T> {
  success: boolean;
  data: T;
  requestId: string;
  timestamp: string;
}

@Injectable()
export class TransformInterceptor<T> implements NestInterceptor<T, Response<T>> {
  intercept(context: ExecutionContext, next: CallHandler): Observable<Response<T>> {
    const request = context.switchToHttp().getRequest<ExtendedRequest>();
    const requestId = request.requestId || 'unknown';

    return next.handle().pipe(
      map((data) => {
        // If data is already an envelope, return as is
        if (data && typeof data === 'object' && 'success' in data && 'requestId' in data) {
          return data;
        }
        return {
          success: true,
          data: data ?? null,
          requestId,
          timestamp: new Date().toISOString(),
        };
      })
    );
  }
}
