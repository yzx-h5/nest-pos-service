import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';

import { EventRegistryController } from '@/controller/event-registry.controller';
import { EventRegistryService } from '@/service/event-registry.service';
import { ApolloModule } from '@/module/apollo.module';
import { CaslModule } from '@/module/casl.module';
import { EventRegistryArticleSchema } from '@/db/schema/event-registry-article.schema';
import { EventRegistryConfigSchema } from '@/db/schema/event-registry-config.schema';
import { EventRegistryArticleDAO } from '@/db/service/event-registry-article-dao';
import { EventRegistryConfigDAO } from '@/db/service/event-registry-config-dao';
import { RedisModule } from '@/module/redis.module';
import { QueueManager } from '@/utils/queue-manager';
import { EventRegistryQueueProcessorService } from '@/service/event-registry-queue.service';
import { EventRegistryConfigService } from '@/service/event-registry-config.service';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: 'EventRegistryArticle', schema: EventRegistryArticleSchema },
      { name: 'EventRegistryConfig', schema: EventRegistryConfigSchema },
    ]),
    RedisModule,
    ApolloModule,
    CaslModule,
  ],
  controllers: [EventRegistryController],
  providers: [
    EventRegistryService,
    EventRegistryArticleDAO,
    EventRegistryConfigDAO,
    EventRegistryConfigService,
    QueueManager,
    EventRegistryQueueProcessorService,
  ],
})
export class EventRegistryModule {}
