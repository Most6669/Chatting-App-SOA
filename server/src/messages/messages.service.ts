import { Injectable, OnModuleInit } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Message } from './message.schema';

// All reading and writing of messages happens here
@Injectable()
export class MessagesService implements OnModuleInit {
  private nextSeq = 1;

  constructor(@InjectModel(Message.name) private messageModel: Model<Message>) {}

  // Runs once at startup: continue numbering after the newest saved message
  async onModuleInit() {
    const newest = await this.messageModel.findOne().sort({ seq: -1 });
    if (newest) {
      this.nextSeq = newest.seq + 1;
    }
  }

  async save(room: string, user: string, text: string) {
    const seq = this.nextSeq;
    this.nextSeq = this.nextSeq + 1; // take the number before waiting, so no two messages share it
    return this.messageModel.create({ seq: seq, room: room, user: user, text: text });
  }

  // The last "limit" messages of a room, oldest first
  async getLatest(room: string, limit = 50) {
    const messages = await this.messageModel.find({ room: room }).sort({ seq: -1 }).limit(limit);
    return messages.reverse();
  }

  // Every message of a room that came after message number "lastSeq"
  async getAfter(room: string, lastSeq: number) {
    return this.messageModel.find({ room: room, seq: { $gt: lastSeq } }).sort({ seq: 1 });
  }
}
