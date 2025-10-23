import { Module } from '@nestjs/common';

import { HealthController } from '@/controller/health.controller';
import { HealthService } from '@/service/health.service';
import { RedisService } from '@/service/redis.service';
import { ApolloConfigService } from '@/service/apollo.service';

@Module({
  controllers: [HealthController],
  providers: [HealthService, RedisService, ApolloConfigService],
})
export class HealthModule {} 