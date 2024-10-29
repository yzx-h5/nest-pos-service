import { Module } from '@nestjs/common';
import { JwtService, JwtModule } from '@nestjs/jwt';

import { configuration } from '@/configuration';
import { JwtAuthService } from '@/servise/jwt.auth.service';
import { RedisService } from '@/servise/redis.service';

@Module({
  imports: [
    JwtModule.register({
      secret: configuration.jwtKey,
      signOptions: { expiresIn: configuration.tokenTimeout },
    }),
  ],
  providers: [JwtAuthService, JwtService, RedisService],
})
export class JwtAuthModule {}
