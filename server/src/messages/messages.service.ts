import { Injectable, OnModuleInit } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Message } from './message.schema';

// All reading and writing of messages happens here
@Injectable()
export class MessagesService implements OnModuleInit {
  private nextSeq = 1;
  private lastSave: Promise<unknown> = Promise.resolve();

  constructor(@InjectModel(Message.name) private messageModel: Model<Message>) {}

  // Runs once at startup: continue numbering after the newest saved message
  async onModuleInit() {
    const newest = await this.messageModel.findOne().sort({ seq: -1 });
    if (newest) {
      this.nextSeq = newest.seq + 1;
    }
  }

  // Save one message at a time, so they finish (and are sent out) in number order.
  // Otherwise number 6 could arrive before 5, and a client dropping in between would lose 5.
  save(room: string, user: string, text: string) {
    const seq = this.nextSeq;
    this.nextSeq = this.nextSeq + 1;
    const result = this.lastSave.then(() =>
      this.messageModel.create({ seq: seq, room: room, user: user, text: text }),
    );
    this.lastSave = result.catch(() => {}); // one failed save must not block the next ones
    return result;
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
