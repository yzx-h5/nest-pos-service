import { Module } from '@nestjs/common';

import { OpenaiController } from '@/controller/openai.controller';
import { OpenaiService } from '@/service/openai.service';
import { CaslAbilityFactory } from '@/casl/ability.factory';
import { RedisModule } from './redis.module';
import { ApolloModule } from './apollo.module';

@Module({
  imports: [RedisModule, ApolloModule],
  controllers: [OpenaiController],
  providers: [OpenaiService, CaslAbilityFactory],
})
export class OpenaiModule {}
