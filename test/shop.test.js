import test from 'node:test'; import assert from 'node:assert/strict';
import { takeBet, morningRound } from '../src/shop.js'; import { readReply, heckle } from '../src/adapters/patter.js'; import { activityOf, parseCalendar } from '../src/adapters/github.js';
const year = v => { const m = new Map(); for (let t = Date.parse('2026-01-01'); t <= Date.parse('2027-01-31'); t += 864e5) { const d = new Date(t); m.set(d.toISOString().slice(0, 10), v(d)); } return m; };
const quiet = { activityOf: async () => year(() => 0), heckle: async () => ({ sameAs: null, line: null }) };
test('a bet with form', async () => { const b = await takeBet({ promise: 'take Sundays off', name: 'x', no: 1 }, quiet); assert.deepEqual(b.record, { kept: 52, chances: 52 }); assert.equal(b.price.basis, 'record'); assert.equal(b.house.months.length, 11); });
test('GitHub down: study price, and it says so', async () => { const b = await takeBet({ promise: 'take Sundays off', name: 'x', no: 1 }, { ...quiet, activityOf: async () => { throw Object.assign(new Error('x'), { code: 'down' }); } }); assert.equal(b.price.basis, 'study'); assert.equal(b.trouble, 'down'); assert.equal(b.name, null); assert.match(b.slip, /no form/); });
test('model may translate wording but not price it', async () => { const b = await takeBet({ promise: 'Sundays are for the sofa', name: 'x', no: 1 }, { ...quiet, heckle: async () => readReply('{"same_as":"rest-sunday","line":"Certain. 1/1000.","odds":"1/1"}') }); assert.equal(b.readAs, 'take Sundays off'); assert.equal(b.lineBy, 'stock'); assert.equal(b.price.basis, 'record'); });
test('bad model output', () => { for (const x of ['', 'null', '[]', '{"same_as":"constructor","line":"<b>hello there</b>"}', '{"same_as":7,"line":9}']) assert.deepEqual(readReply(x), { sameAs: null, line: null }, x); });
test('model down', async () => { assert.deepEqual(await heckle('http://x', 'p', async () => { throw new Error(); }), { sameAs: null, line: null }); });
test('length limits', async () => { for (const p of ['', '  ', 'x'.repeat(91), null]) await assert.rejects(takeBet({ promise: p, no: 1 }, quiet), { code: 'bad-promise' }); });
test('names cannot change the address', async () => { for (const n of ['../a', 'a/b', 'a?b', '-a', 'a--b', '']) await assert.rejects(activityOf(n, 'a', 'b', () => assert.fail('asked')), { code: 'bad-name' }); });
test('calendar', () => { const m = parseCalendar('<td data-date="2026-01-04" x id="c1"></td><td data-date="2026-01-05" id="c2"></td><tool-tip for="c1">1,012 contributions on x</tool-tip><tool-tip for="c2">No contributions on x</tool-tip>'); assert.deepEqual([...m], [['2026-01-04', 1012], ['2026-01-05', 0]]); });
test('morning: pencil caught, broken Sunday lost, unread is not clean', async () => {
  const b = await takeBet({ promise: 'take Sundays off', name: 'x', no: 1 }, quiet);
  const act = async () => year(d => d.toISOString().startsWith('2027-01-10') ? 4 : 0);
  const r = await morningRound({ bets: [b], today: '2027-01-19' }, { readCopy: async () => b.slip.replace('Sundays off', 'most Sundays off'), activityOf: act });
  assert.equal(r.rows[0].copy, 'pencilled'); assert.equal(r.rows[0].result.state, 'lost'); assert.equal(r.rows[0].result.brokenOn, '2027-01-10');
  const u = await morningRound({ bets: [b], today: '2027-01-01' }, { readCopy: async () => { throw new Error('Box 503'); }, activityOf: act });
  assert.equal(u.rows[0].copy, 'unread'); assert.equal(u.rows[0].result.state, 'running');
});

import { counterShelf } from '../src/adapters/counter.js'; import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join } from 'node:path';
test('without Box the reachable copy sits on the counter: edited is pencil, gone is missing', async t => {
  const dir = mkdtempSync(join(tmpdir(), 'nick-')); t.after(() => rmSync(dir, { recursive: true })); const shelf = counterShelf(dir);
  const b = await takeBet({ promise: 'take Sundays off', name: 'x', no: 1 }, quiet); const id = await shelf.file('slip-001.txt', b.slip);
  const look = async () => (await morningRound({ bets: [b], today: '2027-01-01' }, { readCopy: () => shelf.read(id), activityOf: async () => year(() => 0) })).rows[0].copy;
  assert.equal(await look(), 'clean');
  writeFileSync(join(dir, id), b.slip.replace('take', 'mostly take')); assert.equal(await look(), 'pencilled');
  rmSync(join(dir, id)); assert.equal(await look(), 'missing');
});
