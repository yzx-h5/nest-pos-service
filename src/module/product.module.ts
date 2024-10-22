import { Module } from '@nestjs/common';
import { MongooseModule, InjectModel } from '@nestjs/mongoose';
import { PorductController } from '@/controller/product.controller';
import { ProductService } from '@/servise/product.service';
import { ProductSchema } from '@/db/schema/product.schema';
import { CollectSchema } from '@/db/schema/collect.schema';
import { RedisService } from '@/servise/redis.service';
import { OnModuleInit } from '@nestjs/common/interfaces';
import { CaslAbilityFactory } from '@/casl/ability.factory';
import { ProductDAO } from '@/db/service/product-dao';
import { CollectDAO } from '@/db/service/collect-dao';
import { Model } from 'mongoose';
@Module({
  imports: [
    MongooseModule.forFeature([
      { name: 'Product', schema: ProductSchema },
      { name: 'Collect', schema: CollectSchema }
    ]),
  ],
  controllers: [PorductController],
  providers: [ProductService, RedisService, CaslAbilityFactory, ProductDAO, CollectDAO],
})
export class ProductModule implements OnModuleInit {
  constructor(
    @InjectModel('Product') private readonly productModel: Model<any>,
    @InjectModel('Collect') private readonly collectModel: Model<any>,
  ) {}
  async onModuleInit() {
    await this.productModel.ensureIndexes();
    await this.collectModel.ensureIndexes();
  }
}
