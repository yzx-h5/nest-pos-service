import { Module, forwardRef } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { QueueManager } from '@/utils/queue-manager';
import { AutoReviewUtils } from '@/utils/auto-review.utils';
import { FileReviewUtils } from '@/utils/file-review.utils';
import { AutoReviewProcessorService } from '@/service/auto-review.service';
import { RedisModule } from './redis.module';
import { ApolloModule } from './apollo.module';
import { ProductModule } from './product.module';
import { MessageModule } from './message.module';
import { DocumentSchema } from '@/db/schema/file.schema';
import { RoleSchema } from '@/db/schema/role.schema';
import { UserRoleSchema } from '@/db/schema/user-role.schema';
import { FileDAO } from '@/db/service/file-dao';
import { RoleDAO } from '@/db/service/role-dao';
import { UserRoleDAO } from '@/db/service/user-role-dao';

@Module({
  imports: [
    RedisModule,
    ApolloModule,
    forwardRef(() => ProductModule),
    forwardRef(() => MessageModule),
    MongooseModule.forFeature([
      { name: 'Document', schema: DocumentSchema },
      { name: 'Role', schema: RoleSchema },
      { name: 'UserRole', schema: UserRoleSchema },
    ]),
  ],
  providers: [
    QueueManager,
    AutoReviewUtils,
    FileReviewUtils,
    AutoReviewProcessorService,
    FileDAO,
    RoleDAO,
    UserRoleDAO,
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