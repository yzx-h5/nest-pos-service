import { Module } from '@nestjs/common';
import { JwtService, JwtModule } from '@nestjs/jwt';

import { ApolloConfigService } from '@/service/apollo.service';
import { JwtAuthService } from '@/service/jwt.auth.service';
import { RedisService } from '@/service/redis.service';

@Module({
  imports: [JwtModule ],
  providers: [ApolloConfigService, JwtAuthService, JwtService, RedisService],
})
export class JwtAuthModule { }
