import Redis from 'ioredis';
import { Injectable, OnModuleInit } from '@nestjs/common';

import { configuration } from '@/configuration';
@Injectable()
export class RedisService implements OnModuleInit {
  private readonly client: Redis;

  constructor() {
    this.client = new Redis({
      // redis主机
      host: configuration.redisHost,
      // redis端口
      port: configuration.redisPort,
      // redis密码
      password: configuration.redisPassword,
    });
  }

  onModuleInit() {
    this.client.on('connect', () => {
      console.log('Redis connected');
    });

    this.client.on('error', (err) => {
      console.error('Redis error', err);
    });
  }

  async setKeyWithExpiration(
    key: string,
    value: string,
    expiresIn: number,
  ): Promise<void> {
    await this.client.set(key, value);
    // 设置过期时间
    await this.client.expire(key, expiresIn);
  }

  // 增、改
  async set(key: string, value: string) {
    const result = await this.client.set(key, value);
    return result;
  }

  async exists(key: string): Promise<boolean> {
    const result = await this.client.exists(key);
    return result === 1;
  }

  // 查
  async get(key: string): Promise<string> {
    const result = await this.client.get(key);
    return result;
  }

  // 删
  async del(key: string) {
    const result = await this.client.del(key);
    return result;
  }

  // 增、改 哈希类型操作
  async hset(hash: string, key: string, value: string) {
    const result = await this.client.hset(hash, key, value);
    return result;
  }

  // 查
  async hget(hash: string, key: string): Promise<string | null> {
    const result = await this.client.hget(hash, key);
    return result;
  }

  // 删
  async hdel(hash: string, key: string) {
    const result = await this.client.hdel(hash, key);
    return result;
  }
}
