import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';

import { UserController } from '@/controller/user.controller';
import { UserService } from '@/servise/user.service';
import { UserSchema } from '@/db/schema/user.schema';
import { RedisService } from '@/servise/redis.service';
import { CaslAbilityFactory } from '@/casl/ability.factory';
import { UserDAO } from '@/db/service/user-dao';
import { ApolloConfigService } from '@/servise/apollo.service';
@Module({
  imports: [MongooseModule.forFeature([{ name: 'User', schema: UserSchema }])],
  controllers: [UserController],
  providers: [UserService, RedisService, ApolloConfigService, CaslAbilityFactory, UserDAO],
})
export class UserModule {}
