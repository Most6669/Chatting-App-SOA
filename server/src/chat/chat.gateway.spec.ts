import { test } from 'node:test';
import * as assert from 'node:assert';
import { ChatGateway } from './chat.gateway';
import { ChatService } from './chat.service';

test('joining a room that is not in the list is rejected', async () => {
  const chat = new ChatService();
  const gateway = new ChatGateway(chat, {} as any);
  const sent: string[][] = [];
  const fakeSocket: any = { id: 'a', emit: (event: string, data: string) => sent.push([event, data]) };

  await gateway.handleJoin(fakeSocket, { name: 'sam', room: 'secret' });

  assert.deepStrictEqual(sent, [['joinError', 'That room does not exist.']]);
  assert.strictEqual(chat.getUser('a'), undefined);
});
