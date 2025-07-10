import { Module } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { MongooseModule } from '@nestjs/mongoose';

import { JwtAuthModule } from './jwt.module';
import { AuthController } from '@/controller/auth.controller';
import { ApolloConfigService } from '@/service/apollo.service';
import { AuthService } from '@/service/auth.service';
import { JwtAuthService } from '@/service/jwt.auth.service';
import { RedisService } from '@/service/redis.service';
import { UserSchema } from '@/db/schema/user.schema';
import { UserRoleSchema } from '@/db/schema/user-role.schema';
import { RoleSchema } from '@/db/schema/role.schema';
import { MenuItemSchema } from '@/db/schema/menu-item.schema';
import { UserDAO } from '@/db/service/user-dao';
import { UserRoleDAO } from '@/db/service/user-role-dao';
import { MenuItemDAO } from '@/db/service/menu-item-dao';
@Module({
  imports: [
    JwtAuthModule,
    MongooseModule.forFeature([
      { name: 'User', schema: UserSchema },
      { name: 'UserRole', schema: UserRoleSchema },
      { name: 'Role', schema: RoleSchema },
      { name: 'MenuItem', schema: MenuItemSchema }
    ]),
  ],
  controllers: [AuthController],
  providers: [
    AuthService,
    ApolloConfigService,
    JwtAuthService,
    JwtService,
    RedisService,
    UserDAO,
    UserRoleDAO,
    MenuItemDAO,
  ],
  exports: [AuthService],
})
export class AuthModule {}
