import test from 'node:test'; import assert from 'node:assert/strict'; import { mkdtempSync, rmSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join } from 'node:path';
import { makeServer } from '../src/server.js'; import { boxShelf } from '../src/adapters/box.js'; import { allowance, store } from '../src/adapters/store.js';
const html = () => { let s = ''; for (let t = Date.parse('2026-01-01'), i = 0; t <= Date.parse('2026-12-31'); t += 864e5, i++) s += `<td data-date="${new Date(t).toISOString().slice(0, 10)}" id="c${i}"></td><tool-tip for="c${i}">No contributions</tool-tip>`; return s; };
const fake = async u => { u = String(u); if (u.includes('github.com')) return new Response(html()); if (u.endsWith('/gateway/list')) return Response.json({ connections: [{ gateway_base_url: 'http://sprite.internal/v1/gateway/deepgram/k' }] }); if (u.includes('/speak')) return new Response('mp3', { headers: { 'content-type': 'audio/mpeg' } }); return new Response('', { status: 500 }); };
test('counter: bet, pencil, voice, refusals', async t => {
  const dir = mkdtempSync(join(tmpdir(), 'nick-')); const s = makeServer({ dir, get: fake }); await new Promise(r => s.listen(0, '127.0.0.1', r)); t.after(() => { s.close(); s.closeAllConnections(); rmSync(dir, { recursive: true }); });
  const at = `http://127.0.0.1:${s.address().port}`; const post = (p, b) => fetch(at + p, { method: 'POST', body: typeof b === 'string' ? b : JSON.stringify(b) });
  const b = await (await post('/api/bet', { promise: 'take Sundays off', name: '@someone' })).json(); assert.deepEqual(b.record, { kept: 52, chances: 52 });
  assert.equal((await (await post('/api/check', { id: b.id, text: b.slip })).json()).state, 'clean');
  const c = await (await post('/api/check', { id: b.id, text: b.slip.replace('Sundays', 'some Sundays') })).json(); assert.equal(c.state, 'pencilled'); assert.ok(c.line);
  const v = await fetch(`${at}/api/voice/${b.id}/slip`); assert.equal(v.headers.get('content-type'), 'audio/mpeg');
  assert.equal((await post('/api/bet', '{')).status, 400); assert.equal((await post('/api/bet', 'null')).status, 400); assert.equal((await post('/api/bet', { promise: 'x'.repeat(5000) })).status, 400); assert.equal((await post('/api/check', { id: 'no' })).status, 404); assert.equal((await fetch(at + '/../package.json')).status, 404);
  assert.deepEqual((await (await fetch(at + '/api/state')).json()).connected, { box: false, deepgram: true, gemini: false });
});
test('allowance survives a nap and resets next day', t => { const dir = mkdtempSync(join(tmpdir(), 'nick-')); t.after(() => rmSync(dir, { recursive: true })); let d = 'a'; const mk = () => allowance(store(dir), 'v', 2, () => d); assert.ok(mk()()); assert.ok(mk()()); assert.ok(!mk()()); d = 'b'; assert.ok(mk()()); });
test('Box: 404 is a missing slip, 503 is not', async () => { const s = c => boxShelf('http://b', async () => new Response('', { status: c })); assert.equal(await s(404).read('1'), null); await assert.rejects(s(503).read('1'), /Box 503/); });
test('a slip outlives a restart, and a silly stake is refused', async t => {
  const dir = mkdtempSync(join(tmpdir(), 'nick-')); t.after(() => rmSync(dir, { recursive: true }));
  const open = async () => { const s = makeServer({ dir, get: fake }); await new Promise(r => s.listen(0, '127.0.0.1', r)); t.after(() => { s.close(); s.closeAllConnections(); }); return (p, b) => fetch(`http://127.0.0.1:${s.address().port}${p}`, { method: 'POST', body: JSON.stringify(b) }); };
  const first = await open(); const b = await (await first('/api/bet', { promise: 'take Sundays off', name: 'someone', stake: 12 })).json();
  assert.match(b.slip, /STAKE +12 strands/); assert.equal(b.stake, 12);
  const second = await open(); assert.equal((await (await second('/api/check', { id: b.id, text: b.slip })).json()).state, 'clean');
  for (const stake of [0, 41, 1.5, '5']) assert.equal((await second('/api/bet', { promise: 'x', stake })).status, 400);
});
test('three at once get three slip numbers', async t => {
  const dir = mkdtempSync(join(tmpdir(), 'nick-')); const slow = async u => { await new Promise(r => setTimeout(r, 80)); return fake(u); }; const s = makeServer({ dir, get: slow }); await new Promise(r => s.listen(0, '127.0.0.1', r)); t.after(() => { s.close(); s.closeAllConnections(); rmSync(dir, { recursive: true }); });
  const bet = () => fetch(`http://127.0.0.1:${s.address().port}/api/bet`, { method: 'POST', body: JSON.stringify({ promise: 'take Sundays off', name: 'someone' }) }).then(r => r.json());
  const all = await Promise.all([bet(), bet(), bet()]);
  assert.deepEqual(all.map(b => b.no).sort(), [1, 2, 3]); for (const b of all) assert.match(b.slip, new RegExp(`SLIP +${b.no}\n`));
});
