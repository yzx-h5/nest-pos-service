import { Module, forwardRef } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ConcurrentQueueManager } from '@/utils/concurrent-queue-manager';
import { ConcurrentReviewService } from '@/service/concurrent-review.service';
import { QueueHealthService } from '@/service/queue-health.service';
import { QueueMonitorController } from '@/controller/queue-monitor.controller';
import { RedisModule } from './redis.module';
import { AutoReviewUtils } from '@/utils/auto-review.utils';
import { FileReviewUtils } from '@/utils/file-review.utils';
import { ProductModule } from './product.module';
import { MessageModule } from './message.module';
import { AutoReviewModule } from './auto-review.module';
import { ApolloConfigService } from '@/service/apollo.service';
import { RoleSchema } from '@/db/schema/role.schema';
import { UserRoleSchema } from '@/db/schema/user-role.schema';
import { RoleDAO } from '@/db/service/role-dao';
import { UserRoleDAO } from '@/db/service/user-role-dao';

/**
 * 并发审核模块
 * 提供高性能的并发审核处理能力
 */
@Module({
  imports: [
    RedisModule,
    forwardRef(() => ProductModule),
    forwardRef(() => MessageModule),
    forwardRef(() => AutoReviewModule),
    MongooseModule.forFeature([
      { name: 'Role', schema: RoleSchema },
      { name: 'UserRole', schema: UserRoleSchema },
    ]),
  ],
  controllers: [QueueMonitorController],
  providers: [
    ConcurrentQueueManager,
    ConcurrentReviewService,
    QueueHealthService,
    AutoReviewUtils,
    FileReviewUtils,
    ApolloConfigService,
    RoleDAO,
    UserRoleDAO,
  ],
  exports: [
    ConcurrentQueueManager,
    ConcurrentReviewService,
    QueueHealthService,
  ],
})
export class ConcurrentReviewModule {}

