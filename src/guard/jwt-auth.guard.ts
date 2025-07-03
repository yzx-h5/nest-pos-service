import * as jwt from 'jsonwebtoken';
import { get } from 'lodash';
import { JwtService } from '@nestjs/jwt';
import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';

import { configuration } from '@/configuration'
import { ApolloConfigService } from '@/service/apollo.service';
import { RedisService } from '@/service/redis.service';
import { JwtAuthService } from '@/service/jwt.auth.service';
import { getJWT, getJwtUserInfo } from '@/utils/common';


@Injectable()
export class JwtAuthGuard implements CanActivate {
  private apolloConfig;
  private readonly redisService = new RedisService();
  private readonly jwtAuthService = new JwtAuthService(
    new RedisService(),
    new ApolloConfigService(new RedisService())
  );
  private jwtService: JwtService;

  constructor(
    private readonly configService: ApolloConfigService
  ) {
    this.jwtService = new JwtService({
      secret: configuration.jwtKey,
      signOptions: { expiresIn: configuration.tokenTimeout },
    });
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const response = context.switchToHttp().getResponse();

    try {
      this.apolloConfig = await this.configService.getApolloConfig();
      
      this.jwtService = new JwtService({
        secret: get(this.apolloConfig, 'jwtKey', configuration.jwtKey),
        signOptions: { expiresIn: get(this.apolloConfig, 'tokenTimeout', configuration.tokenTimeout) },
      });

      const token = await getJWT(request);
      const payload = get(this.jwtService.decode(token, { complete: true }), 'payload');
      const { jti: jwtid } = payload;
      const userInfo = await getJwtUserInfo(payload);
      const redisPrefix = get(this.apolloConfig, 'redisPrefix', configuration.redisPrefix);
      const key = redisPrefix + jwtid;
      const tokenExists = await this.redisService.get(key);
      
      if (!tokenExists) {
        throw new UnauthorizedException('Token has been invalidated.');
      }

      const jwtKey = get(this.apolloConfig, 'jwtKey', configuration.jwtKey);
      request['user'] = jwt.verify(token, jwtKey);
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