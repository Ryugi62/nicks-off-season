import http from 'node:http'; import { readFileSync } from 'node:fs'; import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url'; import { join, dirname } from 'node:path';
import { store, allowance } from './adapters/store.js'; import { connectors } from './adapters/gateway.js'; import { voice } from './adapters/voice.js'; import { boxShelf } from './adapters/box.js';
import { activityOf } from './adapters/github.js'; import { heckle, stock } from './adapters/patter.js'; import { takeBet } from './shop.js'; import { checkSlip } from './domain/slip.js';
const here = dirname(fileURLToPath(import.meta.url));
export function makeServer({ dir = process.env.NICK_DATA ?? join(here, '../data'), get = fetch } = {}) {
  const db = store(dir), forms = new Map();
  const mayAsk = allowance(db, 'model', 400), maySpeak = allowance(db, 'voice', 250), mayFile = allowance(db, 'box', 400);
  // Kept on disk: the Sprite naps after two quiet minutes and the slip must still be there when it wakes.
  const keep = (id, b) => { const all = db.get('slips', []); all.push([id, b]); db.set('slips', all.slice(-300)); };
  const find = id => db.get('slips', []).find(x => x[0] === id)?.[1];
  let has = {}, looked = 0;
  const links = async () => { if (Date.now() - looked > 60000) { has = await connectors(get); looked = Date.now(); } return has; };
  let shelf = null, shelfAt = '';
  const box = l => { if (l.box !== shelfAt) { shelfAt = l.box; shelf = l.box ? boxShelf(l.box, get) : null; } return shelf; };
  const within = (ms, p, other) => { let t; return Promise.race([p, new Promise(ok => { t = setTimeout(ok, ms, other); })]).finally(() => clearTimeout(t)); };
  // Filed behind the customer's back: the price should not wait for Box.
  const filing = new Map();
  const fileAway = (s, id, b) => {
    if (!s || !mayFile()) return;
    const name = `slip-${String(b.no).padStart(3, '0')}-${id.slice(0, 8)}.txt`;
    filing.set(id, s.file(name, b.slip).then(at => { const all = db.get('slips', []), row = all.find(x => x[0] === id); if (row) { row[1].filed = { in: 'box', id: at, name }; db.set('slips', all); } })
      .catch(e => console.error('slip not filed:', e.message)).finally(() => filing.delete(id)));
  };
  /** What the slip says now. An edit goes to its Box file first, and the file is what gets read back. */
  const copyOf = async (l, id, q) => {
    const said = typeof q.text === 'string' ? q.text : null;
    await within(8000, filing.get(id)); const b = find(id), s = box(l);
    if (s && !b?.filed && q.text === undefined) throw Object.assign(new Error('That slip never reached Box.'), { code: 'box-down' });
    if (!s || !b?.filed || q.text === null) return { text: said, from: 'hand' };
    try { if (said !== null && mayFile()) await s.rewrite(b.filed.id, b.filed.name, said); else if (said !== null) return { text: said, from: 'hand' }; return { text: await s.read(b.filed.id), from: 'box' }; }
    catch (e) { if (said === null) throw Object.assign(new Error('Box is not answering.'), { code: 'box-down' }); console.error('Box:', e.message); return { text: said, from: 'hand' }; }
  };
  // The owner's slips are read again when someone opens the book, so an edit in Box shows without waiting for morning.
  let seen = { t: 0, v: {} };
  const look = async l => {
    const s = box(l); if (!s) return {}; if (Date.now() - seen.t < 15000) return seen.v;
    const mine = db.get('owner-bets', []).filter(b => b.filed?.in === 'box'), v = {};
    await Promise.all(mine.map(async b => { try { const c = checkSlip(b.slip, b.seal, await s.read(b.filed.id)); v[b.no] = { copy: c.state, changes: c.changes }; } catch (e) { console.error('Box:', e.message); } }));
    seen = { t: Date.now(), v }; return v;
  };
  // One look at GitHub per name per ten minutes.
  const form = async (n, a, b) => { const k = n.toLowerCase(), f = forms.get(k); if (f && Date.now() - f.t < 6e5) return f.v; const v = await activityOf(n, a, b, get); if (forms.size > 300) forms.clear(); forms.set(k, { t: Date.now(), v }); return v; };
  const send = (res, code, body, type = 'application/json') => { res.writeHead(code, { 'content-type': type, 'x-content-type-options': 'nosniff', 'cache-control': type.startsWith('font/') ? 'public, max-age=604800' : 'no-store', 'content-security-policy': "default-src 'self'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'" }); res.end(type === 'application/json' ? JSON.stringify(body) : body); };
  const read = req => new Promise((ok, no) => { let s = ''; req.setEncoding('utf8'); req.on('data', c => { s += c; if (s.length > 4000) { no(Object.assign(new Error('Too long.'), { code: 'too-long' })); req.pause(); } }); req.on('end', () => { try { const j = JSON.parse(s); if (!j || typeof j !== 'object') throw 0; ok(j); } catch { no(Object.assign(new Error('That did not arrive as JSON.'), { code: 'bad-json' })); } }); req.on('error', no); });
  const files = { '/': ['index.html', 'text/html; charset=utf-8'], '/app.js': ['app.js', 'text/javascript'], '/favicon.svg': ['favicon.svg', 'image/svg+xml'], '/words.js': ['words.js', 'text/javascript'], '/draw.js': ['draw.js', 'text/javascript'], '/style.css': ['style.css', 'text/css'] };
  for (const f of ['Chango-400', 'BarlowCondensed-600', 'BarlowCondensed-800', 'AbrilFatface-400']) files[`/fonts/${f}.woff2`] = [`fonts/${f}.woff2`, 'font/woff2'];
  return http.createServer(async (req, res) => {
    const path = new URL(req.url, 'http://x').pathname;
    try {
      if (req.method === 'GET' && files[path]) return send(res, 200, readFileSync(join(here, '../public', files[path][0])), files[path][1]);
      if (req.method === 'GET' && path === '/api/state') { const l = await links(), now = await within(3000, look(l), {}), m = db.get('morning', null); if (m) m.rows = m.rows.map(r => ({ ...r, ...now[r.no] })); return send(res, 200, { connected: { box: !!l.box, deepgram: !!l.deepgram, gemini: !!l.gemini }, morning: m, book: db.get('owner-bets', []).map(b => ({ no: b.no, promise: b.promise, odds: b.price.odds, stake: b.stake, wins: b.wins, record: b.record, name: b.name, rule: b.rule, house: b.house, copyIn: b.filed?.in ?? null })) }); }
      if (req.method === 'POST' && path === '/api/bet') {
        const q = await read(req), l = await links();
        const no = Math.max(db.get('till', 0), db.get('owner-bets', []).length) + 1;
        db.set('till', no); // taken before the wait, so two customers at once never share a number
        const b = await takeBet({ promise: q.promise, stake: q.stake, name: q.name ? String(q.name).trim().replace(/^@/, '') : null, no }, { activityOf: form, heckle: p => mayAsk() ? heckle(l.gemini, p, get) : { sameAs: null, line: null } });
        const id = randomUUID(); keep(id, b); fileAway(box(l), id, b);
        return send(res, 200, { id, ...b });
      }
      if (req.method === 'POST' && path === '/api/check') {
        const q = await read(req), b = find(q.id); if (!b) return send(res, 404, { error: 'That slip has gone. Place it again.' });
        const copy = await copyOf(await links(), q.id, q), c = checkSlip(b.slip, b.seal, copy.text);
        return send(res, 200, { ...c, readFrom: copy.from, line: c.state === 'pencilled' ? stock('pencil', b.no) : null });
      }
      const v = path.match(/^\/api\/voice\/([\w-]{36})\/(slip|pencil)$/);
      if (req.method === 'GET' && v) {
        const b = find(v[1]); if (!b) return send(res, 404, { error: 'That slip has gone.' });
        const [x, y] = b.price.odds.split('/');
        const text = v[2] === 'pencil' ? stock('pencil', b.no) : `${b.line} ${y === '1' ? `${x} to one.` : `${x} to ${y}.`}`;
        const a = await voice({ base: (await links()).deepgram, dir: join(dir, 'voice'), allowed: maySpeak, get })(text);
        return a ? send(res, 200, a, 'audio/mpeg') : send(res, 503, { error: 'Nick has lost his voice.' });
      }
      send(res, 404, { error: 'No such counter.' });
    } catch (e) { if (!e.code || typeof e.code !== 'string' || /^[A-Z]/.test(e.code)) { console.error(e); return send(res, 500, { error: 'The shutter came down. Try again.' }); } send(res, 400, { error: e.message, code: e.code }); }
  });
}
if (process.argv[1] === fileURLToPath(import.meta.url)) makeServer().listen(process.env.PORT ?? 8080, '0.0.0.0', () => console.log('open'));
