import { Module, forwardRef } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { QueueManager } from '@/utils/queue-manager';
import { AutoReviewUtils } from '@/utils/auto-review.utils';
import { FileReviewUtils } from '@/utils/file-review.utils';
import { AutoReviewProcessorService } from '@/service/auto-review-processor.service';
import { RedisModule } from './redis.module';
import { ApolloModule } from './apollo.module';
import { ProductModule } from './product.module';
import { DocumentSchema } from '@/db/schema/file.schema';
import { FileDAO } from '@/db/service/file-dao';

@Module({
  imports: [
    RedisModule,
    ApolloModule,
    forwardRef(() => ProductModule),
    MongooseModule.forFeature([{ name: 'Document', schema: DocumentSchema }]),
  ],
  providers: [
    QueueManager,
    AutoReviewUtils,
    FileReviewUtils,
    AutoReviewProcessorService,
    FileDAO,
  ],
  exports: [
    QueueManager,
    AutoReviewUtils,
    FileReviewUtils,
    AutoReviewProcessorService,
    FileDAO,
  ],
})
export class AutoReviewModule {} 