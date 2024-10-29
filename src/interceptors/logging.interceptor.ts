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
    const { body, requestId, originalUrl } = req;
    this.logger.verbose(
      `[start] [${requestId}] [${originalUrl}] params=${JSON.stringify(body)}`,
    );

    const now = Date.now();
    return next.handle().pipe(
      tap(() => {
        this.logger.verbose(
          `[end] [${requestId}] [${originalUrl}] --- ${Date.now() - now}ms`,
        );
      }),
      catchError((err) => {
        let logMessage = '';
        if (err instanceof CommonError || err instanceof HttpException) {
          logMessage = `[通用异常] [${requestId}], 异常=${err.message}, ${
            Date.now() - now
          }ms`;
          this.logger.log(logMessage);
        } else {
          logMessage = `[未知异常] [${requestId}] [${originalUrl}] 异常=${
            err.message
          }, ${Date.now() - now}ms`;
          this.logger.warn(logMessage);
        }

        return throwError(err);
      }),
    );
  }
}
