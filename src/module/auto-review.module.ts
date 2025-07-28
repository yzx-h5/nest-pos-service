import { Module, forwardRef } from '@nestjs/common';
import { QueueManager } from '@/utils/queue-manager';
import { AutoReviewUtils } from '@/utils/auto-review.utils';
import { AutoReviewProcessorService } from '@/service/auto-review-processor.service';
import { RedisModule } from './redis.module';
import { ApolloModule } from './apollo.module';
import { ProductModule } from './product.module';

@Module({
  imports: [
    RedisModule,
    ApolloModule,
    forwardRef(() => ProductModule),
  ],
  providers: [
    QueueManager,
    AutoReviewUtils,
    AutoReviewProcessorService,
  ],
  exports: [
    QueueManager,
    AutoReviewUtils,
    AutoReviewProcessorService,
  ],
})
export class AutoReviewModule {} 