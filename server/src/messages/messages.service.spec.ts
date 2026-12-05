import { test } from 'node:test';
import * as assert from 'node:assert';
import { MessagesService } from './messages.service';

// A fake database, so this test runs without MongoDB
test('numbering continues after the newest saved message', async () => {
  const fakeModel: any = {
    findOne: () => ({ sort: async () => ({ seq: 7 }) }),
    create: async (message: any) => message,
  };
  const service = new MessagesService(fakeModel);
  await service.onModuleInit();

  const first = await service.save('general', 'sam', 'hi');
  const second = await service.save('general', 'sam', 'again');

  assert.strictEqual(first.seq, 8);
  assert.strictEqual(second.seq, 9);
});
