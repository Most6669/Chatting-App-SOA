import { Controller, Get, Sse } from '@nestjs/common';
import { interval, map } from 'rxjs';
import { ChatService } from '../chat/chat.service';

// Normal HTTP and SSE, served by the same server as the WebSocket chat
@Controller()
export class StatsController {
  // This is the same ChatService object the gateway uses, so the numbers are live
  constructor(private chatService: ChatService) {}

  // REST: one request, one answer
  @Get('rooms')
  getRooms() {
    return this.chatService.getRooms();
  }

  // SSE: the connection stays open and the server sends new numbers every second
  @Sse('stats')
  streamStats() {
    return interval(1000).pipe(map(() => ({ data: this.chatService.getStats() })));
  }
}
