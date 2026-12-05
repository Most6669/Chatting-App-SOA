import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Message, MessageSchema } from './messages/message.schema';
import { MessagesService } from './messages/messages.service';
import { ChatGateway } from './chat/chat.gateway';
import { ChatService } from './chat/chat.service';

// The root module. The chat and stats parts get added here in later steps.
@Module({
  imports: [
    // "Async" so MONGODB_URI is read after main.ts has loaded the .env file
    MongooseModule.forRootAsync({
      useFactory: () => ({ uri: process.env.MONGODB_URI, dbName: 'chat', retryAttempts: 2 }),
    }),
    MongooseModule.forFeature([{ name: Message.name, schema: MessageSchema }]),
  ],
  providers: [MessagesService, ChatService, ChatGateway],
})
export class AppModule {}
