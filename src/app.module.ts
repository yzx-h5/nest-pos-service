import {
  Module,
  MiddlewareConsumer,
  NestModule,
  ValidationPipe,
} from '@nestjs/common';

import { APP_PIPE } from '@nestjs/core';
import { AuthModule } from './module/auth.module';
import { CaslModule } from './module/casl.module';
import { JwtAuthModule } from './module/jwt.module';
import { MongooseModule } from '@nestjs/mongoose';
import { Middleware } from './utils/middleware';
import { configuration } from '@/configuration';
import { OpenaiModule } from './module/openai.module';
import { ProductModule } from './module/product.module';
import { RedisModule } from './module/redis.module';
import { UserModule } from './module/user.module';
import { UploadModule } from './module/upload.module';
import { ApiModule } from './module/api.module';

@Module({
  imports: [
    AuthModule,
    CaslModule,
    JwtAuthModule,
    MongooseModule.forRoot(`mongodb://${configuration.mongodbUsername}:${configuration.mongodbPassword}@${configuration.mongodbHost}:${configuration.mongodbPort}/${configuration.mongodbDatabase}?authSource=admin`),
    OpenaiModule,
    ProductModule,
    RedisModule,
    UserModule,
    UploadModule,
    ApiModule,
  ],
  providers: [
    {
      provide: APP_PIPE,
      useClass: ValidationPipe,
    },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(Middleware).forRoutes('*');
  }
}
