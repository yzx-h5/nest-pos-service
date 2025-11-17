import { Module, forwardRef } from '@nestjs/common';
import { Model } from 'mongoose';
import { MongooseModule, InjectModel } from '@nestjs/mongoose';
import { Logger } from '@nestjs/common';

import { ProductController } from '@/controller/product.controller';
import { ProductService } from '@/service/product.service';
import { ProductSchema } from '@/db/schema/product.schema';
import { CollectSchema } from '@/db/schema/collect.schema';
import { DocumentSchema } from '@/db/schema/file.schema';
import { ProductModel } from '@/domain/product';
import { CollectModel } from '@/domain/collect';
import { DocumentModel } from '@/domain/document';
import { ApolloConfigService } from '@/service/apollo.service';
import { RedisService } from '@/service/redis.service';
import { OnModuleInit } from '@nestjs/common/interfaces';
import { CaslAbilityFactory } from '@/casl/ability.factory';
import { ProductDAO } from '@/db/service/product-dao';
import { CollectDAO } from '@/db/service/collect-dao';
import { FileDAO } from '@/db/service/file-dao';
import { CacheInterceptor } from '@/interceptors/cache.interceptor';
import { AutoReviewModule } from './auto-review.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: 'Product', schema: ProductSchema },
      { name: 'Collect', schema: CollectSchema },
      { name: 'Document', schema: DocumentSchema }
    ]),
    forwardRef(() => AutoReviewModule),
  ],
  controllers: [ProductController],
  providers: [
    ApolloConfigService, 
    ProductService, 
    RedisService, 
    CaslAbilityFactory, 
    ProductDAO, 
    CollectDAO, 
    FileDAO,
    CacheInterceptor
  ],
  exports: [ProductDAO],
})
export class ProductModule implements OnModuleInit {
  private readonly logger = new Logger(ProductModule.name);

  constructor(
    @InjectModel('Product') private readonly productModel: Model<ProductModel>,
    @InjectModel('Collect') private readonly collectModel: Model<CollectModel>,
    @InjectModel('Document') private readonly documentModel: Model<DocumentModel>,
  ) {}
  
  async onModuleInit() {
    // 确保基本索引
    await this.productModel.ensureIndexes();
    await this.collectModel.ensureIndexes();
    await this.documentModel.ensureIndexes();
    
    // 添加性能优化索引
    try {
      // 产品集合索引优化
      await this.productModel.collection.createIndex({ 
        pid: 1 
      }, { unique: true });
      
      await this.productModel.collection.createIndex({ 
        uid: 1, 
        createdTime: -1 
      });
      
      await this.productModel.collection.createIndex({ 
        productName: 'text', 
        describe: 'text' 
      });
      
      await this.productModel.collection.createIndex({ 
        onlineTime: -1 
      });
      
      await this.productModel.collection.createIndex({ 
        createdTime: -1 
      });
      
      // 收藏集合索引优化
      await this.collectModel.collection.createIndex({ 
        pid: 1 
      }, { unique: true });
      
      await this.collectModel.collection.createIndex({ 
        'uid': 1 
      });
      
      // 文档集合索引优化
      await this.documentModel.collection.createIndex({ 
        userId: 1, 
        createdTime: -1 
      });
      
      await this.documentModel.collection.createIndex({ 
        fileName: 1 
      });
      
      this.logger.log('产品模块索引优化完成');
    } catch (error) {
      this.logger.error('产品模块索引创建失败:', error);
    }
  }
}
