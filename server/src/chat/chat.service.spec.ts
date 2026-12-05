import { test } from 'node:test';
import * as assert from 'node:assert';
import { ChatService } from './chat.service';

test('joining and leaving updates presence', () => {
  const chat = new ChatService();
  chat.addUser('a', 'sam', 'general', 'tab1');

  assert.strictEqual(chat.findSocketId('sam'), 'a');
  chat.removeUser('a');
  assert.strictEqual(chat.findSocketId('sam'), undefined);
  assert.deepStrictEqual(chat.getPresence(), [
    { name: 'sam', room: 'general', online: false, isAdmin: false, muted: false },
  ]);
});

test('only 2 messages per second are allowed', () => {
  const chat = new ChatService();

  assert.strictEqual(chat.allowMessage('sam', 1000), true);
  assert.strictEqual(chat.allowMessage('sam', 1100), true);
  assert.strictEqual(chat.allowMessage('sam', 1200), false);
  assert.strictEqual(chat.allowMessage('kim', 1200), true); // each user has their own limit
  assert.strictEqual(chat.allowMessage('sam', 2050), true); // the first one is now over 1s old
});

test('mute and kick are remembered', () => {
  const chat = new ChatService();
  chat.mute('sam');
  chat.ban('general', 'sam');

  assert.strictEqual(chat.isMuted('sam'), true);
  assert.strictEqual(chat.isBanned('general', 'sam'), true);
  assert.strictEqual(chat.isBanned('other', 'sam'), false); // kicked from one room only
});
