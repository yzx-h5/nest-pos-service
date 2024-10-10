import { NextFunction, Request, Response } from 'express';
import { Injectable, NestMiddleware } from '@nestjs/common';
@Injectable()
export class Middleware implements NestMiddleware {
  use(req: Request, res: Response, next: NextFunction) {
    const requestId = Date.now().toString();
    res.setHeader('X-Request-Id', requestId);
    req['requestId'] = requestId;
    next();
  }
}
