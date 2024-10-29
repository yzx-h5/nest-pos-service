import { Request } from 'express';
import * as jwt from 'jsonwebtoken';
import { get } from 'lodash';
import { Observable } from 'rxjs';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';

import { configuration } from '@/configuration';
import { RedisService } from '@/servise/redis.service';
import { JwtAuthService } from '@/servise/jwt.auth.service';
import { getJWT, getJwtUserInfo } from '@/utils/common';


@Injectable()
export class JwtAuthGuard implements CanActivate {
  private readonly redisService = new RedisService();
  private readonly jwtAuthService = new JwtAuthService(new RedisService());
  private readonly jwtService = new JwtService();

  constructor(private readonly reflector: Reflector) {
    this.jwtService = new JwtService({
      secret: configuration.jwtKey,
      signOptions: { expiresIn: configuration.tokenTimeout },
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
      const key = configuration.redisPrefix + jwtid;
      const isBlacklisted = await this.redisService.get(key);

      // 检查是否存在redis白名单
      if (!isBlacklisted) {
        throw new UnauthorizedException('Token has been invalidated.');
      }

      request['user'] = jwt.verify(token, configuration.jwtKey);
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

@Injectable()
export class SessionAuthGuard implements CanActivate {
  private readonly redisService = new RedisService();
  private readonly jwtAuthService = new JwtAuthService(new RedisService());
  private readonly jwtService = new JwtService();

  constructor() {
    this.jwtService = new JwtService({
      secret: configuration.jwtKey,
      signOptions: { expiresIn: configuration.tokenTimeout },
    });
  }

  canActivate(
    context: ExecutionContext,
  ): boolean | Promise<boolean> | Observable<boolean> {
    const request = context.switchToHttp().getRequest<Request>();
    return !!get(request, 'session.user');
  }
}
