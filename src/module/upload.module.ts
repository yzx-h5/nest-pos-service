import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';

import { UploadController } from '@/controller/upload.controller';
import { ApolloConfigService } from '@/service/apollo.service';
import { UploadService } from '@/service/upload.service';
import { DocumentSchema } from '@/db/schema/file.schema';
import { RedisService } from '@/service/redis.service';
import { FileDAO } from '@/db/service/file-dao';
import { CaslAbilityFactory } from '@/casl/ability.factory';
import { AutoReviewModule } from './auto-review.module';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: 'Document', schema: DocumentSchema }]),
    AutoReviewModule,
  ],
  controllers: [UploadController],
  providers: [ApolloConfigService, UploadService, RedisService, CaslAbilityFactory, FileDAO],
})
export class UploadModule {}
