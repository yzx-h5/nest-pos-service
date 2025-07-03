import { Module } from '@nestjs/common';
import { JwtService, JwtModule } from '@nestjs/jwt';

import { JwtAuthService } from '@/service/jwt.auth.service';
import { RedisModule } from './redis.module';
import { ApolloModule } from './apollo.module';

@Module({
  imports: [JwtModule, RedisModule, ApolloModule],
  providers: [JwtAuthService, JwtService],
})
export class JwtAuthModule { }
