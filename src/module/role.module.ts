import { Module } from '@nestjs/common';
import { Model } from 'mongoose';
import { MongooseModule, InjectModel } from '@nestjs/mongoose';
import { Logger } from '@nestjs/common';
import { OnModuleInit } from '@nestjs/common/interfaces';

import { RoleController } from '@/controller/role.controller';
import { RoleService } from '@/service/role.service';
import { RoleSeedService } from '@/service/role-seed.service';
import { RoleSchema } from '@/db/schema/role.schema';
import { MenuItemSchema } from '@/db/schema/menu-item.schema';
import { ApiSchema } from '@/db/schema/api.scheama';
import { ApolloModule } from './apollo.module';
import { RedisModule } from './redis.module';
import { CaslAbilityFactory } from '@/casl/ability.factory';
import { RoleDAO } from '@/db/service/role-dao';
import { MenuItemDAO } from '@/db/service/menu-item-dao';
import { ApiDAO } from '@/db/service/api-dao';
import { CacheInterceptor } from '@/interceptors/cache.interceptor';
import { RoleModel } from '@/domain/role';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: 'Role', schema: RoleSchema },
      { name: 'MenuItem', schema: MenuItemSchema },
      { name: 'Api', schema: ApiSchema }
    ]),
    RedisModule,
    ApolloModule
  ],
  controllers: [RoleController],
  providers: [
    RoleService,
    RoleSeedService,
    CaslAbilityFactory, 
    RoleDAO,
    MenuItemDAO,
    ApiDAO,
    CacheInterceptor
  ],
  exports: [RoleService],
})
export class RoleModule implements OnModuleInit {
  private readonly logger = new Logger(RoleModule.name);

  constructor(
    @InjectModel('Role') private readonly roleModel: Model<RoleModel>,
    private readonly roleSeedService: RoleSeedService,
  ) {}
  
  async onModuleInit() {
    // 确保基本索引
    await this.roleModel.ensureIndexes();
    try {
      await this.roleModel.collection.createIndex({ 
        id: 1 
      }, { unique: true });
      
      await this.roleModel.collection.createIndex({ 
        roleCode: 1 
      }, { unique: true });
      
      await this.roleModel.collection.createIndex({ 
        uid: 1, 
        createdTime: -1 
      });
      
      await this.roleModel.collection.createIndex({ 
        status: 1 
      });
      
      await this.roleModel.collection.createIndex({ 
        createdTime: -1 
      });
      
      await this.roleModel.collection.createIndex({ 
        roleName: 'text',
        description: 'text'
      });
      
      this.logger.log('角色模块索引优化完成');
    } catch (error) {
      this.logger.error('角色模块索引创建失败:', error);
    }
    
    // 初始化种子数据
    await this.roleSeedService.seedDefaultRoles();
  }
} 