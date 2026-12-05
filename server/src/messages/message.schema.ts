import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';

// The shape of one chat message in MongoDB (collection: "messages")
@Schema()
export class Message {
  // A number that only goes up: 1, 2, 3... Used to find "messages after the last one I saw"
  @Prop({ required: true, unique: true })
  seq!: number;

  @Prop({ required: true })
  room!: string;

  @Prop({ required: true })
  user!: string;

  @Prop({ required: true })
  text!: string;

  @Prop({ default: Date.now })
  createdAt!: Date;
}

export const MessageSchema = SchemaFactory.createForClass(Message);
