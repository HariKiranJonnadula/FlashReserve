import { Injectable, NestMiddleware } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { v4 as uuidv4 } from 'uuid';

export interface ExtendedRequest extends Request {
  requestId?: string;
  startTime?: number;
}

@Injectable()
export class RequestIdMiddleware implements NestMiddleware {
  use(req: ExtendedRequest, res: Response, next: NextFunction) {
    const requestId = (req.headers['x-request-id'] as string) || uuidv4();
    req.requestId = requestId;
    req.startTime = Date.now();
    res.setHeader('x-request-id', requestId);
    next();
  }
}
