import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { MetricsService } from '@/service/metrics.service';

@Injectable()
export class MetricsInterceptor implements NestInterceptor {
  constructor(private readonly metricsService: MetricsService) {}

  intercept<T = unknown>(context: ExecutionContext, next: CallHandler): Observable<T> {
    const startTime = Date.now();
    const request = context.switchToHttp().getRequest();
    const response = context.switchToHttp().getResponse();
    
    const method = request.method;
    const route = request.route?.path || request.url;
    
    return next.handle().pipe(
      tap({
        next: (data) => {
          const duration = (Date.now() - startTime) / 1000;
          const statusCode = response.statusCode;
          
          // 记录HTTP请求指标
          this.metricsService.recordHttpRequest(method, route, statusCode);
          this.metricsService.recordHttpRequestDuration(method, route, duration);
          this.metricsService.recordApiResponseTime(route, duration);
        },
        error: (error) => {
          const duration = (Date.now() - startTime) / 1000;
          const statusCode = response.statusCode || 500;
          
          // 记录失败的HTTP请求指标
          this.metricsService.recordHttpRequest(method, route, statusCode);
          this.metricsService.recordHttpRequestDuration(method, route, duration);
          this.metricsService.recordApiResponseTime(route, duration);
        },
      }),
    );
  }
}