import { Module } from '@nestjs/common';
import { JwtService, JwtModule } from '@nestjs/jwt';

import { ApolloConfigService } from '@/servise/apollo.service';
import { JwtAuthService } from '@/servise/jwt.auth.service';
import { RedisService } from '@/servise/redis.service';

@Module({
  imports: [ JwtModule ],
  providers: [ApolloConfigService, JwtAuthService, JwtService, RedisService],
})
export class JwtAuthModule {}
