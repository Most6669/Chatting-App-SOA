import {
  ConnectedSocket,
  MessageBody,
  OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { MessagesService } from '../messages/messages.service';
import { ChatService } from './chat.service';

// Browser input can be anything: keep only real text, trimmed and not too long
function cleanText(value: unknown, maxLength: number) {
  if (typeof value !== 'string') {
    return '';
  }
  return value.trim().slice(0, maxLength);
}

// All the Socket.IO events of the chat
@WebSocketGateway({ cors: { origin: process.env.CLIENT_URL || 'http://localhost:3000' } })
export class ChatGateway implements OnGatewayDisconnect {
  @WebSocketServer()
  server!: Server;

  constructor(
    private chatService: ChatService,
    private messagesService: MessagesService,
  ) {}

  @SubscribeMessage('join')
  async handleJoin(@ConnectedSocket() socket: Socket, @MessageBody() body: any) {
    const name = cleanText(body?.name, 20);
    const room = cleanText(body?.room, 20);

    if (!name || !room) {
      socket.emit('joinError', 'Name and room are required.');
      return;
    }
    const sessionId = cleanText(body?.sessionId, 100);
    const otherId = this.chatService.findSocketId(name);
    if (otherId && otherId !== socket.id) {
      // Same sessionId = the same browser tab coming back before we noticed it had dropped
      if (!sessionId || this.chatService.getUser(otherId)!.sessionId !== sessionId) {
        socket.emit('joinError', 'That name is already online.');
        return;
      }
      this.chatService.removeUser(otherId);
      this.server.sockets.sockets.get(otherId)?.disconnect(true);
    }

    // If this connection was already in a room, leave it first
    const old = this.chatService.removeUser(socket.id);
    if (old) {
      socket.to(old.room).emit('typing', { name: old.name, isTyping: false });
      socket.leave(old.room);
    }

    socket.join(room); // Socket.IO uses this to deliver room messages
    this.chatService.addUser(socket.id, name, room, sessionId); // our own record of who is where
    this.server.emit('presence', this.chatService.getPresence()); // everyone is told

    try {
      // State recovery: a returning client says the last message number it has
      const lastSeq = body.lastSeq;
      const history = Number.isInteger(lastSeq)
        ? await this.messagesService.getAfter(room, lastSeq) // only what was missed
        : await this.messagesService.getLatest(room); // first visit
      socket.emit('history', history); // only the person who joined
    } catch (error) {
      console.error(error);
      socket.emit('errorMsg', 'Could not load the history.');
    }
  }

  @SubscribeMessage('sendMessage')
  async handleMessage(@ConnectedSocket() socket: Socket, @MessageBody() body: any) {
    const user = this.chatService.getUser(socket.id);
    const text = cleanText(body?.text, 500);
    if (!user || !text) {
      return;
    }

    if (!this.chatService.allowMessage(user.name)) {
      socket.emit('errorMsg', 'Too fast (max 2 per second). Not sent: ' + text);
      return;
    }

    try {
      const message = await this.messagesService.save(user.room, user.name, text);
      this.server.to(user.room).emit('message', message); // only this room
    } catch (error) {
      console.error(error);
      socket.emit('errorMsg', 'Message could not be saved.');
    }
  }

  @SubscribeMessage('typing')
  handleTyping(@ConnectedSocket() socket: Socket, @MessageBody() body: any) {
    const user = this.chatService.getUser(socket.id);
    if (!user) {
      return;
    }
    // socket.to(room) = everyone in the room except the sender
    socket.to(user.room).emit('typing', { name: user.name, isTyping: body?.isTyping === true });
  }

  // Runs by itself when a browser closes or loses the connection
  handleDisconnect(socket: Socket) {
    const user = this.chatService.removeUser(socket.id);
    if (user) {
      this.server.to(user.room).emit('typing', { name: user.name, isTyping: false });
      this.server.emit('presence', this.chatService.getPresence());
    }
  }
}
