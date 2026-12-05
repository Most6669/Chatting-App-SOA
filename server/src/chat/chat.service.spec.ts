import { test } from 'node:test';
import * as assert from 'node:assert';
import { ChatService } from './chat.service';

test('joining and leaving updates presence', () => {
  const chat = new ChatService();
  chat.addUser('a', 'sam', 'general');

  assert.strictEqual(chat.isNameTaken('sam', 'b'), true);
  chat.removeUser('a');
  assert.strictEqual(chat.isNameTaken('sam', 'b'), false);
  assert.deepStrictEqual(chat.getPresence(), [{ name: 'sam', room: 'general', online: false }]);
});
