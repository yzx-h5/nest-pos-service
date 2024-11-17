import { Module } from '@nestjs/common';

import { OpenaiController } from '@/controller/openai.controller';
import { ApolloConfigService } from '@/servise/apollo.service';
import { OpenaiService } from '@/servise/openai.service';
import { RedisService } from '@/servise/redis.service';
import { CaslAbilityFactory } from '@/casl/ability.factory';

@Module({
  imports: [
  ],
  controllers: [OpenaiController],
  providers: [ApolloConfigService, OpenaiService, RedisService, CaslAbilityFactory],
})
export class OpenaiModule {}
