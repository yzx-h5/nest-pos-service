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
  private maskSensitiveData(obj: unknown, depth: number = 0): unknown {
    // 防止递归过深
    if (depth > 10) {
      return '[RECURSION_LIMIT_REACHED]';
    }

    if (typeof obj === 'string') {
      // 检查是否为data URL格式的base64数据
      if (/^data:[^;]+;base64,/.test(obj)) {
        return '[BASE64_DATA_MASKED]';
      }
      
      // 检查是否包含data URL格式的base64数据（在HTML内容中）
      if (/data:[^;]+;base64,[A-Za-z0-9+/=]+/.test(obj)) {
        // 直接替换，不再递归处理
        return obj.replace(/data:[^;]+;base64,[A-Za-z0-9+/=]+/g, '[BASE64_DATA_MASKED]');
      }
      
      // 检查是否为纯base64数据 (长度>20且符合base64格式)
      if (obj.length > 20 && /^[A-Za-z0-9+/]+=*$/.test(obj)) {
        // 进一步验证：base64字符串长度应该是4的倍数，或者以1-3个=结尾
        const cleanStr = obj.replace(/=/g, '');
        if (cleanStr.length % 4 === 0 || (cleanStr.length % 4 === 2 && obj.endsWith('==')) || (cleanStr.length % 4 === 3 && obj.endsWith('='))) {
          return '[BASE64_DATA_MASKED]';
        }
      }
      
      // 检查是否包含明显的base64特征（如包含大量字母数字组合的长字符串）
      if (obj.length > 50 && /^[A-Za-z0-9+/=]+$/.test(obj) && obj.length % 4 === 0) {
        return '[BASE64_DATA_MASKED]';
      }
      
      // 检查是否包含base64编码的字符串（更宽松的检测）
      if (obj.length > 100 && /[A-Za-z0-9+/]{20,}={0,2}/.test(obj)) {
        // 如果字符串很长且包含大量base64特征字符，则屏蔽
        const base64Ratio = (obj.match(/[A-Za-z0-9+/]/g) || []).length / obj.length;
        if (base64Ratio > 0.8) {
          return '[BASE64_DATA_MASKED]';
        }
      }
      
      return obj;
    }
    
    if (Array.isArray(obj)) {
      return obj.map(item => this.maskSensitiveData(item, depth + 1));
    }
    
    if (obj && typeof obj === 'object') {
      const masked = {};
      for (const [key, value] of Object.entries(obj)) {
        masked[key] = this.maskSensitiveData(value, depth + 1);
      }
      return masked;
    }
    
    return obj;
  }

  intercept<T = unknown>(context: ExecutionContext, next: CallHandler): Observable<T> {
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

