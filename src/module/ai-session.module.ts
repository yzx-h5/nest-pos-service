import { Module } from '@nestjs/common';
import { Model } from 'mongoose';
import { MongooseModule, InjectModel } from '@nestjs/mongoose';
import { Logger } from '@nestjs/common';
import { OnModuleInit } from '@nestjs/common/interfaces';

import { AISessionController } from '@/controller/ai-session.controller';
import { AISessionService } from '@/service/ai-session.service';
import { AISessionSchema } from '@/db/schema/ai-session.schema';
import { AISessionMessageSchema } from '@/db/schema/ai-session-message.schema';
import { AISessionDAO } from '@/db/service/ai-session-dao';
import { AISessionMessageDAO } from '@/db/service/ai-session-message-dao';
import { ApolloModule } from './apollo.module';
import { RedisModule } from './redis.module';
import { CaslAbilityFactory } from '@/casl/ability.factory';
import { CacheInterceptor } from '@/interceptors/cache.interceptor';
import { AISessionModel } from '@/domain/ai-session';
import { AISessionMessageModel } from '@/domain/ai-session';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: 'AISession', schema: AISessionSchema },
      { name: 'AISessionMessage', schema: AISessionMessageSchema }
    ]),
    RedisModule,
    ApolloModule
  ],
  controllers: [AISessionController],
  providers: [
    AISessionService,
    AISessionDAO,
    AISessionMessageDAO,
    CaslAbilityFactory,
    CacheInterceptor
  ],
  exports: [AISessionService],
})
export class AISessionModule implements OnModuleInit {
  private readonly logger = new Logger(AISessionModule.name);

  constructor(
    @InjectModel('AISession') private readonly aiSessionModel: Model<AISessionModel>,
    @InjectModel('AISessionMessage') private readonly aiSessionMessageModel: Model<AISessionMessageModel>,
  ) {}
  
  async onModuleInit() {
    // 确保基本索引
    await Promise.all([
      this.aiSessionModel.ensureIndexes(),
      this.aiSessionMessageModel.ensureIndexes()
    ]);
    
    // 添加性能优化索引
    try {
      // AI会话集合索引优化
      await this.aiSessionModel.collection.createIndex({ 
        id: 1 
      }, { unique: true });
      
      await this.aiSessionModel.collection.createIndex({ 
        userId: 1, 
        updatedAt: -1 
      });
      
      await this.aiSessionModel.collection.createIndex({ 
        userId: 1 
      });
      
      await this.aiSessionModel.collection.createIndex({ 
        createdAt: -1 
      });
      
      await this.aiSessionModel.collection.createIndex({ 
        title: 'text'
      });
      
      // AI会话消息集合索引优化
      await this.aiSessionMessageModel.collection.createIndex({ 
        id: 1 
      }, { unique: true });
      
      await this.aiSessionMessageModel.collection.createIndex({ 
        sessionId: 1, 
        createdAt: 1 
      });
      
      await this.aiSessionMessageModel.collection.createIndex({ 
        sessionId: 1 
      });
      
      await this.aiSessionMessageModel.collection.createIndex({ 
        createdAt: -1 
      });
      
      await this.aiSessionMessageModel.collection.createIndex({ 
        role: 1 
      });
      
      this.logger.log('AI会话模块索引优化完成');
    } catch (error) {
      this.logger.error('AI会话模块索引创建失败:', error);
    }
  }
}
