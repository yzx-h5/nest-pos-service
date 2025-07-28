import { Module, forwardRef } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';

import { StatsService } from '@/service/stats.service';
import { UserDAO } from '@/db/service/user-dao';
import { MenuItemDAO } from '@/db/service/menu-item-dao';
import { ProductDAO } from '@/db/service/product-dao';
import { RoleDAO } from '@/db/service/role-dao';
import { ApiDAO } from '@/db/service/api-dao';
import { UserSchema } from '@/db/schema/user.schema';
import { MenuItemSchema } from '@/db/schema/menu-item.schema';
import { ProductSchema } from '@/db/schema/product.schema';
import { RoleSchema } from '@/db/schema/role.schema';
import { ApiSchema } from '@/db/schema/api.scheama';
import { AutoReviewModule } from './auto-review.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: 'User', schema: UserSchema },
      { name: 'MenuItem', schema: MenuItemSchema },
      { name: 'Product', schema: ProductSchema },
      { name: 'Role', schema: RoleSchema },
      { name: 'Api', schema: ApiSchema },
    ]),
    forwardRef(() => AutoReviewModule),
  ],
  providers: [
    StatsService,
    UserDAO,
    MenuItemDAO,
    ProductDAO,
    RoleDAO,
    ApiDAO,
  ],
  exports: [StatsService],
})
export class StatsModule {} 