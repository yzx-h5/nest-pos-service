import * as uuid from 'uuid';
import { get } from 'lodash';
import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';

import { configuration } from '@/configuration';
import { RedisService } from './redis.service';

@Injectable()
export class JwtAuthService {
  private readonly redisPrefix = configuration.redisPrefix;
  private readonly jwtService: JwtService;

  constructor(private readonly redisService: RedisService) {
    this.jwtService = new JwtService({
      secret: configuration.jwtKey,
      signOptions: { expiresIn: configuration.tokenTimeout },
    });
  }

  async signPayload(payload: any): Promise<string> {
    const token = uuid.v4();
    const expiresIn = configuration.tokenTimeout;
    const key = this.redisPrefix + token;
    await this.redisService.setKeyWithExpiration(
      key,
      '1',
      configuration.redisTimeout,
    );
    return this.jwtService.sign(payload, { expiresIn, jwtid: token });
  }

  async updatePayload(
    key: string,
    jwtid: string,
    payload: any,
  ): Promise<string> {
    const expiresIn = configuration.tokenTimeout;
    await this.redisService.setKeyWithExpiration(
      key,
      '1',
      configuration.redisTimeout,
    );
    return await this.jwtService.sign(payload, { expiresIn, jwtid });
  }

  async invalidateToken(token: string): Promise<number> {
    if (!token) {
      return 0;
    }
    const jti = get(this.jwtService.decode(token, { complete: true }), 'payload.jti');
    const key = this.redisPrefix + jti;
    let result = 0;
    if (await this.redisService.get(key)) {
      result = await this.redisService.del(key);
    }
    return result;
  }
}
