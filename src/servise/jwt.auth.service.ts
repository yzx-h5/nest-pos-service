import * as uuid from 'uuid';
import { get } from 'lodash';
import { Request, Response } from 'express';
import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';

import { configuration } from '@/configuration'
import { RedisService } from './redis.service';
import { getJWT, handleResponse } from '@/utils/common';
import { ApolloConfigService } from '@/servise/apollo.service';

@Injectable()
export class JwtAuthService {
  private apolloConfig;
  private redisPrefix;
  private jwtService: JwtService;

  constructor(
    private readonly redisService: RedisService,
    private readonly configService: ApolloConfigService
  ) {
    this.jwtService = new JwtService({
      secret: get(this.apolloConfig, 'jwtKey', configuration.jwtKey),
      signOptions: { expiresIn: this.getTokenTimeout() },
    });
    this.redisPrefix = get(this.apolloConfig, 'redisPrefix', configuration.redisPrefix);
  }

  getTokenTimeout () {
    return get(this.apolloConfig, 'tokenTimeout', configuration.tokenTimeout);
  }

  async onModuleInit () {
    this.apolloConfig = await this.configService.getApolloConfig();
  }

  async checkToken (req: Request, res: Response): Promise<any> {
    try {
      const token = await getJWT(req);
      const jti = get(this.jwtService.decode(token, { complete: true }), 'payload.jti');
      const result = await this.redisService.get(this.redisPrefix + jti) ? 1 : 0;
      handleResponse({ res, statusCode: result ? 200 : 403, message: result ? 'Success' : 'Token is invalid' });
      return;
    } catch (error) {
      return error;
    }
  }

  async signPayload (payload: any): Promise<string> {
    this.apolloConfig = await this.configService.getApolloConfig();
    const token = uuid.v4();
    const expiresIn = this.getTokenTimeout();
    const key = this.redisPrefix + token;
    await this.redisService.setKeyWithExpiration(
      key,
      '1',
      Number(this.apolloConfig.redisTimeout || configuration.redisTimeout),
    );
    return this.jwtService.sign(payload, { expiresIn, jwtid: token });
  }

  async updatePayload (
    key: string,
    jwtid: string,
    payload: any,
  ): Promise<string> {
    this.apolloConfig = await this.configService.getApolloConfig();
    const expiresIn = this.getTokenTimeout();
    await this.redisService.setKeyWithExpiration(
      key,
      '1',
      Number(this.apolloConfig.redisTimeout || configuration.redisTimeout),
    );
    return await this.jwtService.sign(payload, { expiresIn, jwtid });
  }

  async invalidateToken (token: string): Promise<number> {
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
