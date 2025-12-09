import { Module } from '@nestjs/common';
import { Model } from 'mongoose';
import { MongooseModule, InjectModel } from '@nestjs/mongoose';
import { Logger } from '@nestjs/common';

import { MenuItemController } from '@/controller/menu-item.controller';
import { MenuItemService } from '@/service/menu-item.service';
import { MenuItemSeedService } from '@/service/menu-item-seed.service';
import { MenuItemSchema } from '@/db/schema/menu-item.schema';
import { ApolloModule } from './apollo.module';
import { RedisModule } from './redis.module';
import { OnModuleInit } from '@nestjs/common/interfaces';
import { CaslAbilityFactory } from '@/casl/ability.factory';
import { MenuItemDAO } from '@/db/service/menu-item-dao';
import { CacheInterceptor } from '@/interceptors/cache.interceptor';
import { MenuItemModel } from '@/domain';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: 'MenuItem', schema: MenuItemSchema }
    ]),
    RedisModule,
    ApolloModule
  ],
  controllers: [MenuItemController],
  providers: [
    MenuItemService, 
    MenuItemSeedService,
    CaslAbilityFactory, 
    MenuItemDAO,
    CacheInterceptor
  ],
})
export class MenuItemModule implements OnModuleInit {
  private readonly logger = new Logger(MenuItemModule.name);

  constructor(
    @InjectModel('MenuItem') private readonly menuItemModel: Model<MenuItemModel>,
    private readonly menuItemSeedService: MenuItemSeedService,
  ) {}
  
  async onModuleInit() {
    // 确保基本索引
    await this.menuItemModel.ensureIndexes();
    
    // 添加性能优化索引
    try {
      // 菜单项集合索引优化
      await this.menuItemModel.collection.createIndex({ 
        id: 1 
      }, { unique: true });
      
      await this.menuItemModel.collection.createIndex({ 
        uid: 1, 
        createdTime: -1 
      });
      
      await this.menuItemModel.collection.createIndex({ 
        createdTime: -1 
      });
      
      await this.menuItemModel.collection.createIndex({ 
        parentId: 1 
      });
      
      await this.menuItemModel.collection.createIndex({ 
        level: 1,
        order: 1
      });
      
      await this.menuItemModel.collection.createIndex({ 
        isActive: 1 
      });
      
      await this.menuItemModel.collection.createIndex({ 
        title: 'text',
        path: 'text'
      });
    } catch (error) {
      this.logger.error('菜单项模块索引创建失败:', error);
    }

    await this.menuItemSeedService.seedDefaultRoute();
  }
} 