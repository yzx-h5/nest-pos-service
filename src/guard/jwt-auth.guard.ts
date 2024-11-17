import * as jwt from 'jsonwebtoken';
import { get } from 'lodash';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';

import { ApolloConfigService } from '@/servise/apollo.service';
import { RedisService } from '@/servise/redis.service';
import { JwtAuthService } from '@/servise/jwt.auth.service';
import { getJWT, getJwtUserInfo } from '@/utils/common';


@Injectable()
export class JwtAuthGuard implements CanActivate {
  private apolloConfig;
  private readonly redisService = new RedisService();
  private readonly jwtAuthService = new JwtAuthService(
    new RedisService(),
    new ApolloConfigService(new RedisService())
  );
  private jwtService = new JwtService();

  constructor(
    private reflector: Reflector,
    private readonly configService: ApolloConfigService
  ) {}

  async onModuleInit() {
    this.apolloConfig = await this.configService.getApolloConfig();
    this.jwtService = new JwtService({
      secret: this.apolloConfig.jwtKey,
      signOptions: { expiresIn: this.apolloConfig.tokenTimeout },
    });
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const response = context.switchToHttp().getResponse();

    try {
      const token = await getJWT(request);
      const payload = get(this.jwtService.decode(token, { complete: true }), 'payload');
      const { jti: jwtid } = payload;
      const userInfo = await getJwtUserInfo(payload);
      const key = this.apolloConfig.redisPrefix + jwtid;
      const isBlacklisted = await this.redisService.get(key);

      if (!isBlacklisted) {
        throw new UnauthorizedException('Token has been invalidated.');
      }

      request['user'] = jwt.verify(token, this.apolloConfig.jwtKey);
      const jwtToken = await this.jwtAuthService.updatePayload(key, jwtid, userInfo);

      response.setHeader('Access-Control-Allow-Origin', '*');
      response.setHeader('Access-Control-expose-Headers', 'x-token');
      response.set('x-token', `${jwtToken}`);

      return true;
    } catch (error) {
      if (error.name === 'TokenExpiredError') {
        throw new UnauthorizedException('Token has expired');
      } else {
        throw new ForbiddenException('Token is invalid');
      }
    }
  }
}