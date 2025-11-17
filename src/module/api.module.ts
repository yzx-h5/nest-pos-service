import { Module } from '@nestjs/common';
import { Model } from 'mongoose';
import { MongooseModule, InjectModel } from '@nestjs/mongoose';
import { Logger } from '@nestjs/common';

import { ApiController } from '@/controller/api.controller';
import { ApiService } from '@/service/api.service';
import { SeedService } from '@/service/seed.service';
import { ApiSchema } from '@/db/schema/api.scheama';
import { ApolloModule } from './apollo.module';
import { RedisModule } from './redis.module';
import { OnModuleInit } from '@nestjs/common/interfaces';
import { CaslAbilityFactory } from '@/casl/ability.factory';
import { ApiDAO } from '@/db/service/api-dao';
import { CacheInterceptor } from '@/interceptors/cache.interceptor';
import { ApiModel } from '@/domain';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: 'Api', schema: ApiSchema }
    ]),
    RedisModule,
    ApolloModule
  ],
  controllers: [ApiController],
  providers: [
    ApiService, 
    SeedService, 
    CaslAbilityFactory, 
    ApiDAO,
    CacheInterceptor
  ],
})
export class ApiModule implements OnModuleInit {
  private readonly logger = new Logger(ApiModule.name);

  constructor(
    @InjectModel('Api') private readonly apiModel: Model<ApiModel>,
  ) {}
  
  async onModuleInit() {
    // 确保基本索引
    await this.apiModel.ensureIndexes();
    
    // 添加性能优化索引
    try {
      // API集合索引优化
      await this.apiModel.collection.createIndex({ 
        key: 1 
      }, { unique: true });
      
      await this.apiModel.collection.createIndex({ 
        id: 1 
      }, { unique: true });
      
      await this.apiModel.collection.createIndex({ 
        uid: 1, 
        createdTime: -1 
      });
      
      await this.apiModel.collection.createIndex({ 
        createdTime: -1 
      });
      
      await this.apiModel.collection.createIndex({ 
        key: 'text',
        value: 'text'
      });
      
      this.logger.log('API模块索引优化完成');
    } catch (error) {
      this.logger.error('API模块索引创建失败:', error);
    }
  }
} 