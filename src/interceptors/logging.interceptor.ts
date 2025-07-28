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

  /**
   * 屏蔽敏感数据（如base64）
   */
  private maskSensitiveData(obj: any): any {
    if (typeof obj === 'string') {
      // 检查是否为base64数据 (长度>50且符合base64格式)
      if (obj.length > 50 && /^[A-Za-z0-9+/]+=*$/.test(obj)) {
        return '[BASE64_DATA_MASKED]';
      }
      // 检查是否包含data:image或data:application等base64前缀
      if (/^data:[^;]+;base64,/.test(obj)) {
        return '[BASE64_DATA_MASKED]';
      }
      return obj;
    }
    
    if (Array.isArray(obj)) {
      return obj.map(item => this.maskSensitiveData(item));
    }
    
    if (obj && typeof obj === 'object') {
      const masked = {};
      for (const [key, value] of Object.entries(obj)) {
        masked[key] = this.maskSensitiveData(value);
      }
      return masked;
    }
    
    return obj;
  }

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const req = context.switchToHttp().getRequest();
    const { body, requestId, originalUrl, method } = req;
    
    // 屏蔽敏感数据后再打印日志
    const maskedBody = this.maskSensitiveData(body);
    this.logger.verbose(
      `Request [${method}] [${originalUrl}] [RequestId: ${requestId}] - Payload: ${JSON.stringify(maskedBody)}`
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
