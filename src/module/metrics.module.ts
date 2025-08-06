import { Module, Global } from '@nestjs/common';
import { MetricsService } from '@/service/metrics.service';
import { MetricsInterceptor } from '@/interceptors/metrics.interceptor';

@Global()
@Module({
  providers: [
    MetricsService,
    MetricsInterceptor,
  ],
  exports: [
    MetricsService,
    MetricsInterceptor,
  ],
})
export class MetricsModule {}