/* eslint-disable prettier/prettier */
import {
  Module,
  NestModule,
  MiddlewareConsumer,
  ValidationPipe,
} from '@nestjs/common';
import { APP_PIPE } from '@nestjs/core';
import { MongooseModule } from '@nestjs/mongoose';
import { configuration } from '@/configuration';
import { UserModule } from './module/user.module';
import { ProductModule } from './module/product.module';
import { AuthModule } from './module/auth.module';
import { UploadModule } from './module/upload.module';
import { JwtAuthModule } from './module/jwt.module';
import { RedisModule } from './module/redis.module';
import { Middleware } from './utils/middleware';
import { CaslModule } from './module/casl.module';

@Module({
  imports: [
    MongooseModule.forRoot(`mongodb://${configuration.mongodbUsername}:${configuration.mongodbPassword}@${configuration.mongodbHost}:${configuration.mongodbPort}/${configuration.mongodbDatabase}?authSource=admin`),
    UserModule,
    ProductModule,
    AuthModule,
    UploadModule,
    JwtAuthModule,
    RedisModule,
    CaslModule,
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
