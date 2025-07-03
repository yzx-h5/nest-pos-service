import { Module } from '@nestjs/common';

import { ApolloConfigService } from '@/service/apollo.service';
import { RedisModule } from './redis.module';

@Module({
  imports: [RedisModule],
  providers: [ApolloConfigService],
  exports: [ApolloConfigService],
})
export class ApolloModule {}
