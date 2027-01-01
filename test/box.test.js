import test from 'node:test'; import assert from 'node:assert/strict'; import { mkdtempSync, rmSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join } from 'node:path';
import { makeServer } from '../src/server.js'; import { store } from '../src/adapters/store.js'; import { boxShelf } from '../src/adapters/box.js'; import { takeBet } from '../src/shop.js';
/** A small Box: folders, uploads, new versions, downloads. */
function fakeBox() {
  const files = new Map(), folders = []; let n = 100, down = false;
  const get = async (u, o = {}) => {
    const p = new URL(u); if (p.pathname.endsWith('/gateway/list')) return Response.json({ connections: [{ gateway_base_url: 'http://sprite.internal/v1/gateway/box/k' }] });
    const path = p.pathname.split('/gateway/box/k')[1]; if (!path || down) return new Response('', { status: 503 });
    if (path === '/2.0/folders/0/items') { await new Promise(r => setTimeout(r, 5)); return Response.json({ entries: folders, total_count: folders.length }); }
    if (path === '/2.0/folders') { const f = { id: String(++n), type: 'folder', name: JSON.parse(o.body).name }; folders.push(f); return Response.json(f); }
    // The gateway takes uploads at its own address and refuses Box's.
    const up = path.match(/^\/upload\/files\/(?:(\d+)\/)?content$/), down1 = path.match(/^\/2\.0\/files\/(\d+)\/content$/);
    if (o.method === 'POST' && !up) return new Response('', { status: 403 });
    if (up) { const a = JSON.parse(o.body.get('attributes')), id = up[1] ?? String(++n); assert.equal([...o.body.keys()][0], 'attributes'); files.set(id, { name: a.name, text: await o.body.get('file').text(), v: (files.get(id)?.v ?? 0) + 1 }); return Response.json({ entries: [{ id }] }); }
    if (down1) return files.has(down1[1]) ? new Response(files.get(down1[1]).text) : new Response('', { status: 404 });
    return new Response('', { status: 500 });
  };
  return { get, files, folders, set down(x) { down = x; } };
}
async function shop(t, prep = () => {}) {
  const box = fakeBox(), dir = mkdtempSync(join(tmpdir(), 'nick-')); await prep(store(dir), box);
  const s = makeServer({ dir, get: box.get }); await new Promise(r => s.listen(0, '127.0.0.1', r)); t.after(() => { s.close(); s.closeAllConnections(); rmSync(dir, { recursive: true }); });
  const at = `http://127.0.0.1:${s.address().port}`;
  return { box, state: async () => (await fetch(at + '/api/state')).json(), post: async (p, b) => { const r = await fetch(at + p, { method: 'POST', body: JSON.stringify(b) }); return { status: r.status, ...await r.json() }; } };
}
test('each slip is one file in one folder, and an edit made in Box is caught', async t => {
  const { box, post } = await shop(t);
  const bets = await Promise.all(['a', 'b', 'c'].map(x => post('/api/bet', { promise: `learn ${x} chords` })));
  assert.equal((await post('/api/check', { id: bets[0].id })).state, 'clean');
  for (const b of bets) await post('/api/check', { id: b.id });
  assert.equal(box.folders.length, 1); assert.equal(box.files.size, 3);
  const f = [...box.files.values()].find(f => f.text === bets[0].slip); assert.ok(f); f.text = f.text.replace('learn', 'nearly learn');
  const c = await post('/api/check', { id: bets[0].id }); assert.equal(c.state, 'pencilled'); assert.equal(c.readFrom, 'box'); assert.match(c.changes[0].now, /nearly learn/);
  box.files.clear(); assert.equal((await post('/api/check', { id: bets[1].id })).state, 'missing');
});
test('a slip handed back becomes a new version of the same file', async t => {
  const { box, post } = await shop(t); const b = await post('/api/bet', { promise: 'call mum every week' });
  const c = await post('/api/check', { id: b.id, text: b.slip.replace('every week', 'most weeks') });
  assert.equal(c.state, 'pencilled'); assert.equal(c.readFrom, 'box'); assert.equal(box.files.size, 1);
  const [f] = box.files.values(); assert.equal(f.v, 2); assert.match(f.text, /most weeks/);
  assert.equal((await post('/api/check', { id: b.id, text: null })).state, 'missing'); assert.equal(box.files.size, 1);
});
test('Box down: bets and checks still work, and an unread copy is never called clean', async t => {
  const { box, post } = await shop(t); const b = await post('/api/bet', { promise: 'floss' }); await post('/api/check', { id: b.id }); box.down = true;
  assert.equal((await post('/api/bet', { promise: 'floss' })).status, 200);
  const c = await post('/api/check', { id: b.id, text: b.slip.replace('floss', 'mostly floss') }); assert.equal(c.state, 'pencilled'); assert.equal(c.readFrom, 'hand');
  assert.equal((await post('/api/check', { id: b.id })).status, 400);
});
test("the owner's book shows an edit made in Box without waiting for morning", async t => {
  let id; const { box, state } = await shop(t, async (db, box) => {
    const b = await takeBet({ promise: 'floss', no: 1 }, { activityOf: null, heckle: async () => ({ sameAs: null, line: null }) });
    id = await boxShelf('http://sprite.internal/v1/gateway/box/k', box.get).file('slip-001.txt', b.slip); b.filed = { in: 'box', id };
    db.set('owner-bets', [b]); db.set('morning', { day: '2027-01-01', at: '2027-01-01T06:05:00Z', rows: [{ no: 1, copy: 'clean', changes: [] }] }); box.files.get(id).text = b.slip.replace('floss', 'floss on Fridays');
  });
  const s = await state(); assert.equal(s.connected.box, true); assert.equal(s.morning.rows[0].copy, 'pencilled');
});
