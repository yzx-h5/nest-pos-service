import { Module } from '@nestjs/common';
import { Model } from 'mongoose';
import { MongooseModule, InjectModel } from '@nestjs/mongoose';

import { ApiController } from '@/controller/api.controller';
import { ApiService } from '@/service/api.service';
import { SeedService } from '@/service/seed.service';
import { ApiSchema } from '@/db/schema/api.scheama';
import { ApolloConfigService } from '@/service/apollo.service';
import { RedisService } from '@/service/redis.service';
import { OnModuleInit } from '@nestjs/common/interfaces';
import { CaslAbilityFactory } from '@/casl/ability.factory';
import { ApiDAO } from '@/db/service/api-dao';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: 'Api', schema: ApiSchema }
    ]),
  ],
  controllers: [ApiController],
  providers: [ApolloConfigService, ApiService, SeedService, RedisService, CaslAbilityFactory, ApiDAO],
})
export class ApiModule implements OnModuleInit {
  constructor(
    @InjectModel('Api') private readonly apiModel: Model<any>,
  ) {}
  
  async onModuleInit() {
    await this.apiModel.ensureIndexes();
  }
} 