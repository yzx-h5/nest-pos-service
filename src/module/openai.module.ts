import { Module } from '@nestjs/common';

import { OpenaiController } from '@/controller/openai.controller';
import { ApolloConfigService } from '@/service/apollo.service';
import { OpenaiService } from '@/service/openai.service';
import { RedisService } from '@/service/redis.service';
import { CaslAbilityFactory } from '@/casl/ability.factory';

@Module({
  imports: [
  ],
  controllers: [OpenaiController],
  providers: [ApolloConfigService, OpenaiService, RedisService, CaslAbilityFactory],
})
export class OpenaiModule {}
