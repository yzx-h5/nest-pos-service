import { Module } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { MongooseModule } from '@nestjs/mongoose';

import { JwtAuthModule } from './jwt.module';
import { AuthController } from '@/controller/auth.controller';
import { ApolloConfigService } from '@/servise/apollo.service';
import { AuthService } from '@/servise/auth.service';
import { JwtAuthService } from '@/servise/jwt.auth.service';
import { RedisService } from '@/servise/redis.service';
import { UserSchema } from '@/db/schema/user.schema';
import { UserDAO } from '@/db/service/user-dao';
@Module({
  imports: [
    JwtAuthModule,
    MongooseModule.forFeature([{ name: 'User', schema: UserSchema }]),
  ],
  controllers: [AuthController],
  providers: [
    AuthService,
    ApolloConfigService,
    JwtAuthService,
    JwtService,
    RedisService,
    UserDAO,
  ],
  exports: [AuthService],
})
export class AuthModule {}
