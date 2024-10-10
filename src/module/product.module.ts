import { Module } from '@nestjs/common';
import { MongooseModule, InjectModel } from '@nestjs/mongoose';
import { PorductController } from '@/controller/product.controller';
import { ProductService } from '@/servise/product.service';
import { ProductSchema } from '@/db/schema/product.schema';
import { RedisService } from '@/servise/redis.service';
import { OnModuleInit } from '@nestjs/common/interfaces';
import { CaslAbilityFactory } from '@/casl/ability.factory';
import { ProductDAO } from '@/db/service/product-dao';
import { Model } from 'mongoose';
@Module({
  imports: [
    MongooseModule.forFeature([{ name: 'Product', schema: ProductSchema }]),
  ],
  controllers: [PorductController],
  providers: [ProductService, RedisService, CaslAbilityFactory, ProductDAO],
})
export class ProductModule implements OnModuleInit {
  constructor(
    @InjectModel('Product') private readonly productModel: Model<any>,
  ) {}
  async onModuleInit() {
    await this.productModel.ensureIndexes();
  }
}
