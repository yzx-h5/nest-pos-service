import { Module } from '@nestjs/common';

import { ApolloConfigService } from '@/service/apollo.service';
import { RedisService } from '@/service/redis.service';
@Module({
  providers: [ApolloConfigService, RedisService],
  exports: [ApolloConfigService],
})
export class ApolloModule {}
