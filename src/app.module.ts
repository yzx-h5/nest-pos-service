import {
  Module,
  MiddlewareConsumer,
  NestModule,
  ValidationPipe,
} from '@nestjs/common';

import { APP_PIPE, APP_INTERCEPTOR } from '@nestjs/core';
import { PrometheusModule } from '@willsoto/nestjs-prometheus';
import { AuthModule } from './module/auth.module';
import { CaslModule } from './module/casl.module';
import { JwtAuthModule } from './module/jwt.module';
import { StatsModule } from './module/stats.module';
import { MongooseModule } from '@nestjs/mongoose';
import { Middleware } from './utils/middleware';
import { configuration } from '@/configuration';
import { OpenaiModule } from './module/openai.module';
import { ProductModule } from './module/product.module';
import { RedisModule } from './module/redis.module';
import { UserModule } from './module/user.module';
import { UploadModule } from './module/upload.module';
import { ApiModule } from './module/api.module';
import { RoleModule } from './module/role.module';
import { UserRoleModule } from './module/user-role.module';
import { HealthModule } from './module/health.module';
import { MenuItemModule } from './module/menu-item.module';
import { AutoReviewModule } from './module/auto-review.module';
import { ConcurrentReviewModule } from './module/concurrent-review.module';
import { MetricsModule } from './module/metrics.module';
import { AISessionModule } from './module/ai-session.module';
import { MessageModule } from './module/message.module';
import { TemplateModule } from './module/template.module';
import { MetricsInterceptor } from './interceptors/metrics.interceptor';
import { EventRegistryModule } from './module/event-registry.module';
import { ScheduleModule } from '@nestjs/schedule';
@Module({
  imports: [
    ScheduleModule.forRoot(),
    AuthModule,
    AutoReviewModule,
    ConcurrentReviewModule,
    ApiModule,
    CaslModule,
    JwtAuthModule,
    StatsModule,
    MongooseModule.forRoot(
      `mongodb://${configuration.mongodbUsername}:${configuration.mongodbPassword}`
      + `@${configuration.mongodbHost}:${configuration.mongodbPort},${configuration.mongodbHost}:${configuration.mongodbPort + 1},${configuration.mongodbHost}:${configuration.mongodbPort + 2}`
      + `/${configuration.mongodbDatabase}?authSource=myDatabase&replicaSet=rs0`,
      {
        maxPoolSize: configuration.mongodbMaxPoolSize,
        minPoolSize: configuration.mongodbMinPoolSize,
        maxIdleTimeMS: configuration.mongodbMaxIdleTimeMS,
        serverSelectionTimeoutMS: configuration.mongodbServerSelectionTimeoutMS,
        socketTimeoutMS: configuration.mongodbSocketTimeoutMS,
        connectTimeoutMS: configuration.mongodbConnectTimeoutMS,
        bufferCommands: configuration.mongodbBufferCommands,
        retryWrites: configuration.mongodbRetryWrites,
        retryReads: configuration.mongodbRetryReads,
        monitorCommands: configuration.mongodbMonitorCommands,
        heartbeatFrequencyMS: configuration.mongodbHeartbeatFrequencyMS,
        writeConcern: {
          w: configuration.mongodbWriteConcernW,
          j: configuration.mongodbWriteConcernJ,
          wtimeout: configuration.mongodbWriteConcernWtimeout,
        },
        readConcern: {
          level: configuration.mongodbReadConcernLevel,
        },
        compressors: configuration.mongodbCompressors,
        zlibCompressionLevel: configuration.mongodbZlibCompressionLevel,
      },
    ),    
    OpenaiModule,
    ProductModule,
    PrometheusModule.register({
      defaultMetrics: {
        enabled: true,
      },
      path: '/metrics',
      defaultLabels: {
        app: 'nest-pos-service',
      },
    }),
    RedisModule,
    UserModule,
    UploadModule,
    RoleModule,
    UserRoleModule,
    HealthModule,
    MenuItemModule,
    MetricsModule,
    AISessionModule,
    MessageModule,
    TemplateModule,
    EventRegistryModule,
  ],
  providers: [
    {
      provide: APP_PIPE,
      useClass: ValidationPipe,
    },
    {
      provide: APP_INTERCEPTOR,
      useClass: MetricsInterceptor,
    },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(Middleware).forRoutes('*');
  }
}
