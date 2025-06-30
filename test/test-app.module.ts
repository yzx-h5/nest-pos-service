import {
  Module,
  MiddlewareConsumer,
  NestModule,
  ValidationPipe,
} from '@nestjs/common';
import { APP_PIPE } from '@nestjs/core';
import { MongooseModule } from '@nestjs/mongoose';
import { AuthModule } from '../src/module/auth.module';
import { CaslModule } from '../src/module/casl.module';
import { JwtAuthModule } from '../src/module/jwt.module';
import { Middleware } from '../src/utils/middleware';

@Module({
  imports: [
    AuthModule,
    CaslModule,
    JwtAuthModule,
    // 使用内存 MongoDB 进行测试，避免外部依赖
    MongooseModule.forRoot('mongodb://localhost:27017/test-db', {
      connectTimeoutMS: 5000,
      serverSelectionTimeoutMS: 5000,
    }),
    // 注意：Redis 模块被移除，因为测试中可能不需要
    // 如果需要 Redis，可以使用 redis-memory-server 或模拟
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