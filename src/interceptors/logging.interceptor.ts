import { Observable, throwError } from 'rxjs';
import { catchError, tap } from 'rxjs/operators';
import {
  CallHandler,
  ExecutionContext,
  HttpException,
  Injectable,
  NestInterceptor,
  Logger,
} from '@nestjs/common';

import { CommonError } from '@/error/common.error';

/**
 * 业务请求日志
 */
@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger(LoggingInterceptor.name);

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const req = context.switchToHttp().getRequest();
    const { body, requestId, originalUrl, method } = req;
    this.logger.verbose(
      `Request [${method}] [${originalUrl}] [RequestId: ${requestId}] - Payload: ${JSON.stringify(body)}`
    );

    const now = Date.now();
    return next.handle().pipe(
      tap(() => {
        const duration = Date.now() - now;
        this.logger.verbose(
          `Request [${method}] [${originalUrl}] [RequestId: ${requestId}] - Completed in ${duration}ms`
        );
      }),
      catchError((err) => {
        const duration = Date.now() - now;
        let logMessage = '';

        if (err instanceof CommonError || err instanceof HttpException) {
          logMessage = `[ERROR] [${err.constructor.name}] [RequestId: ${req.requestId}] - ${err.message} (Duration: ${duration}ms)`;
          this.logger.error(logMessage, err.stack);
        } else {
          logMessage = `[ERROR] [Unknown Error] [RequestId: ${req.requestId}] - ${err.message} (Duration: ${duration}ms)`;
          this.logger.warn(logMessage, err.stack);
        }

        return throwError(err);
      }),
    );
  }
}
