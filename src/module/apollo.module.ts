import { Module } from '@nestjs/common';

import { ApolloConfigService } from '@/servise/apollo.service';
import { RedisService } from '@/servise/redis.service';
@Module({
  providers: [ApolloConfigService, RedisService],
  exports: [ApolloConfigService],
})
export class ApolloModule {}
