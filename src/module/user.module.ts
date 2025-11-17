import { Module } from '@nestjs/common';
import { MongooseModule, InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Logger } from '@nestjs/common';

import { JwtAuthModule } from './jwt.module';
import { UserRoleModule } from './user-role.module';
import { UserController } from '@/controller/user.controller';
import { UserService } from '@/service/user.service';
import { UserSchema } from '@/db/schema/user.schema';
import { RedisModule } from './redis.module';
import { ApolloModule } from './apollo.module';
import { CaslAbilityFactory } from '@/casl/ability.factory';
import { UserDAO } from '@/db/service/user-dao';
import { CacheInterceptor } from '@/interceptors/cache.interceptor';
import { OnModuleInit } from '@nestjs/common/interfaces';
import { UserModel } from '@/domain/user';

@Module({
  imports: [
    JwtAuthModule,
    UserRoleModule,
    MongooseModule.forFeature([{ name: 'User', schema: UserSchema }]),
    RedisModule,
    ApolloModule
  ],
  controllers: [UserController],
  providers: [
    UserService,
    UserDAO,
    CaslAbilityFactory,
    CacheInterceptor
  ],
  exports: [UserService],
})
export class UserModule implements OnModuleInit {
  private readonly logger = new Logger(UserModule.name);

  constructor(
    @InjectModel('User') private readonly userModel: Model<UserModel>,
  ) {}
  
  async onModuleInit() {
    // 确保基本索引
    await this.userModel.ensureIndexes();
    
    // 添加性能优化索引
    try {
      // 用户集合索引优化
      await this.userModel.collection.createIndex({ 
        email: 1 
      }, { unique: true });
      
      await this.userModel.collection.createIndex({ 
        username: 1 
      }, { unique: true });
      
      await this.userModel.collection.createIndex({ 
        mobile: 1 
      }, { sparse: true });
      
      await this.userModel.collection.createIndex({ 
        role: 1 
      });
      
      await this.userModel.collection.createIndex({ 
        createdTime: -1 
      });
      
      await this.userModel.collection.createIndex({ 
        realName: 'text',
        email: 'text',
        username: 'text'
      });
      
      this.logger.log('用户模块索引优化完成');
    } catch (error) {
      this.logger.error('用户模块索引创建失败:', error);
    }
  }
}
