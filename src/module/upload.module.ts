import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';

import { UploadController } from '@/controller/upload.controller';
import { ApolloConfigService } from '@/servise/apollo.service';
import { UploadService } from '@/servise/upload.service';
import { DocumentSchema } from '@/db/schema/file.schema';
import { RedisService } from '@/servise/redis.service';
import { FileDAO } from '@/db/service/file-dao';
import { CaslAbilityFactory } from '@/casl/ability.factory';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: 'Document', schema: DocumentSchema }]),
  ],
  controllers: [UploadController],
  providers: [ApolloConfigService, UploadService, RedisService, CaslAbilityFactory, FileDAO],
})
export class UploadModule {}
