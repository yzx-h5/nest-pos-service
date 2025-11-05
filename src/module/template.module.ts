import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { TemplateSchema } from '@/db/schema/template.schema';
import { UserRoleSchema } from '@/db/schema/user-role.schema';
import { RoleSchema } from '@/db/schema/role.schema';
import { TemplateDAO } from '@/db/service/template-dao';
import { UserRoleDAO } from '@/db/service/user-role-dao';
import { TemplateService } from '@/service/template.service';
import { TemplateController } from '@/controller/template.controller';
import { JwtAuthModule } from './jwt.module';
import { ApolloModule } from './apollo.module';
import { CaslModule } from './casl.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: 'Template', schema: TemplateSchema },
      { name: 'UserRole', schema: UserRoleSchema },
      { name: 'Role', schema: RoleSchema },
    ]),
    JwtAuthModule,
    ApolloModule,
    CaslModule,
  ],
  controllers: [TemplateController],
  providers: [TemplateDAO, UserRoleDAO, TemplateService],
  exports: [TemplateService, TemplateDAO],
})
export class TemplateModule {}

