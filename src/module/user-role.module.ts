import { Module } from '@nestjs/common';
import { Model } from 'mongoose';
import { MongooseModule, InjectModel } from '@nestjs/mongoose';
import { Logger } from '@nestjs/common';
import { OnModuleInit } from '@nestjs/common/interfaces';

import { UserRoleController } from '@/controller/user-role.controller';
import { UserRoleService } from '@/service/user-role.service';
import { UserRoleSchema } from '@/db/schema/user-role.schema';
import { RoleSchema } from '@/db/schema/role.schema';
import { ApolloModule } from './apollo.module';
import { RedisModule } from './redis.module';
import { CaslAbilityFactory } from '@/casl/ability.factory';
import { UserRoleDAO } from '@/db/service/user-role-dao';
import { RoleDAO } from '@/db/service/role-dao';
import { CacheInterceptor } from '@/interceptors/cache.interceptor';
import { UserRoleModel } from '@/domain/user-role';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: 'UserRole', schema: UserRoleSchema },
      { name: 'Role', schema: RoleSchema }
    ]),
    RedisModule,
    ApolloModule
  ],
  controllers: [UserRoleController],
  providers: [
    UserRoleService,
    UserRoleDAO,
    RoleDAO,
    CaslAbilityFactory, 
    CacheInterceptor
  ],
  exports: [UserRoleService, UserRoleDAO],
})
export class UserRoleModule implements OnModuleInit {
  private readonly logger = new Logger(UserRoleModule.name);

  constructor(
    @InjectModel('UserRole') private readonly userRoleModel: Model<UserRoleModel>,
  ) {}
  
  async onModuleInit() {
    // 确保基本索引
    await this.userRoleModel.ensureIndexes();
    
    // 添加性能优化索引
    try {
      // 用户角色关联表索引优化
      await this.userRoleModel.collection.createIndex({ 
        id: 1 
      }, { unique: true });
      
      await this.userRoleModel.collection.createIndex({ 
        userId: 1, 
        roleId: 1 
      }, { unique: true });
      
      await this.userRoleModel.collection.createIndex({ 
        userId: 1, 
        status: 1 
      });
      
      await this.userRoleModel.collection.createIndex({ 
        roleId: 1, 
        status: 1 
      });
      
      await this.userRoleModel.collection.createIndex({ 
        status: 1,
        expiryTime: 1
      });
      
      await this.userRoleModel.collection.createIndex({ 
        assignedTime: -1 
      });
      
      this.logger.log('用户角色模块索引优化完成');
    } catch (error) {
      this.logger.error('用户角色模块索引创建失败:', error);
    }
  }
} 