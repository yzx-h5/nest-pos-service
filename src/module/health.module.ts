import { Module } from '@nestjs/common';

import { HealthController } from '@/controller/health.controller';
import { RedisService } from '@/service/redis.service';
import { ApolloConfigService } from '@/service/apollo.service';

@Module({
  controllers: [HealthController],
  providers: [RedisService, ApolloConfigService],
})
export class HealthModule {} 