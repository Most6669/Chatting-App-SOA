import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Message, MessageSchema } from './messages/message.schema';
import { MessagesService } from './messages/messages.service';
import { ChatGateway } from './chat/chat.gateway';
import { ChatService } from './chat/chat.service';
import { StatsController } from './stats/stats.controller';

// The root module: one server that serves WebSocket (the gateway) and HTTP + SSE (the controller)
@Module({
  imports: [
    // "Async" so MONGODB_URI is read after main.ts has loaded the .env file
    MongooseModule.forRootAsync({
      useFactory: () => ({ uri: process.env.MONGODB_URI, dbName: 'chat', retryAttempts: 2 }),
    }),
    MongooseModule.forFeature([{ name: Message.name, schema: MessageSchema }]),
  ],
  controllers: [StatsController],
  providers: [MessagesService, ChatService, ChatGateway],
})
export class AppModule {}
