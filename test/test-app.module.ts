import {
  Module,
  MiddlewareConsumer,
  NestModule,
  ValidationPipe,
} from '@nestjs/common';
import { APP_PIPE } from '@nestjs/core';
import { AuthModule } from '../src/module/auth.module';
import { CaslModule } from '../src/module/casl.module';
import { JwtAuthModule } from '../src/module/jwt.module';
import { MetricsModule } from '../src/module/metrics.module';
import { Middleware } from '../src/utils/middleware';

/**
 * 测试专用模块
 * 不连接真实数据库，使用 Mock 服务
 */
@Module({
  imports: [
    MetricsModule, // 必须在 AuthModule 之前，因为它是 Global 模块
    JwtAuthModule,
    CaslModule,
    AuthModule,
  ],
  providers: [
    {
      provide: APP_PIPE,
      useClass: ValidationPipe,
    },
  ],
})
export class TestAppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(Middleware).forRoutes('*');
  }
} 