import { Module } from '@nestjs/common';

import { RedisService } from '@/servise/redis.service';
@Module({
  providers: [RedisService],
  exports: [RedisService],
})
export class RedisModule {}
