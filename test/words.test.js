import test from 'node:test'; import assert from 'node:assert/strict';
import { compare, lit, soften } from '../public/words.js';
const board = (a, b) => compare(a, b).map(lit);
test('only words that really differ are lit', () => {
  assert.deepEqual(board('take Sundays off', 'take most Sundays off'), ['', 'most']);
  assert.deepEqual(board('take most Sundays off', 'take Sundays off'), ['most', '']);
  assert.deepEqual(board('ship something every week', 'ship something most weeks'), ['every', 'most']);
  assert.deepEqual(board('take Sundays off', 'Take Sundays off, mostly'), ['', 'mostly']);
  assert.deepEqual(board('take Sundays off', 'take Sundays off!'), ['', '']);
});
test('softening always changes a word', () => {
  for (const t of ['take Sundays off', 'take weekends off', "I'll take my Sundays off", 'ship something every week', 'ship something every day', 'eat fewer biscuits', '매일 걷기'])
    assert.notDeepEqual(board(t, soften(t)), ['', ''], t);
});
test('every single day softens into English', async () => { const { soften } = await import('../public/words.js'); assert.equal(soften('run every single day'), 'run most days'); assert.equal(soften('keep every single one of them off'), 'keep most of them off'); assert.equal(soften('ship something every week'), 'ship something most weeks'); });
