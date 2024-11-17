import * as uuid from 'uuid';
import { get } from 'lodash';
import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';

import { RedisService } from './redis.service';
import { ApolloConfigService } from '@/servise/apollo.service';

@Injectable()
export class JwtAuthService {
  private apolloConfig;
  private redisPrefix;
  private jwtService: JwtService;

  constructor(
    private readonly redisService: RedisService,
    private readonly configService: ApolloConfigService
  ) {}

  async onModuleInit() {
    this.apolloConfig = await this.configService.getApolloConfig();
    this.jwtService = new JwtService({
      secret: this.apolloConfig.jwtKey,
      signOptions: { expiresIn: this.apolloConfig.tokenTimeout },
    });
    this. redisPrefix = this.apolloConfig.redisPrefix;
  }

  async signPayload(payload: any): Promise<string> {
    const token = uuid.v4();
    const expiresIn = this.apolloConfig.tokenTimeout;
    const key = this.redisPrefix + token;
    await this.redisService.setKeyWithExpiration(
      key,
      '1',
      this.apolloConfig.redisTimeout,
    );
    return this.jwtService.sign(payload, { expiresIn, jwtid: token });
  }

  async updatePayload(
    key: string,
    jwtid: string,
    payload: any,
  ): Promise<string> {
    const expiresIn = this.apolloConfig.tokenTimeout;
    await this.redisService.setKeyWithExpiration(
      key,
      '1',
      this.apolloConfig.redisTimeout,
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
