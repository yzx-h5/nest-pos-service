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
    private readonly configService: ApolloConfigService
  ) {
    this.jwtService = new JwtService({
      secret: get(this.apolloConfig, 'jwtKey', configuration.jwtKey),
      signOptions: { expiresIn: get(this.apolloConfig, 'tokenTimeout', configuration.tokenTimeout)},
    });
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const response = context.switchToHttp().getResponse();

    try {
      this.apolloConfig = await this.configService.getApolloConfig();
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
        console.log(error);
        
        throw new ForbiddenException('Token is invalid');
      }
    }
  }
}