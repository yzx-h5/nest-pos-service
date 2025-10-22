import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { MessageSchema } from '@/db/schema/message.schema';
import { MessageDAO } from '@/db/service/message-dao';
import { MessageService } from '@/service/message.service';
import { MessageController } from '@/controller/message.controller';
import { JwtAuthModule } from './jwt.module';
import { ApolloModule } from './apollo.module';
import { CaslModule } from './casl.module';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: 'Message', schema: MessageSchema }]),
    JwtAuthModule,
    ApolloModule,
    CaslModule,
  ],
  controllers: [MessageController],
  providers: [MessageDAO, MessageService],
  exports: [MessageService, MessageDAO],
})
export class MessageModule {}

