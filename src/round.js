// Run by a Sprites automation every morning. The owner's own bets only.
import { store } from './adapters/store.js'; import { connectors } from './adapters/gateway.js'; import { boxShelf } from './adapters/box.js';
import { activityOf } from './adapters/github.js'; import { heckle } from './adapters/patter.js'; import { morningRound, takeBet } from './shop.js';
import { fileURLToPath } from 'node:url'; import { join, dirname } from 'node:path';
const db = store(process.env.NICK_DATA ?? join(dirname(fileURLToPath(import.meta.url)), '../data'));
const has = await connectors(); const shelf = has.box ? boxShelf(has.box) : null;
const today = new Date().toISOString().slice(0, 10);
const bets = db.get('owner-bets', []);
const [cmd, promise, name, stake] = process.argv.slice(2);
if (cmd === 'bet') {
  const b = await takeBet({ promise, name, stake: Number(stake ?? 10), no: bets.length + 1 }, { activityOf, heckle: p => heckle(has.gemini, p) });
  if (shelf) b.fileId = await shelf.file(`slip-${String(b.no).padStart(3, '0')}.txt`, b.slip);
  bets.push(b); db.set('owner-bets', bets); console.log(b.slip, '\n', b.fileId ? 'filed in Box' : 'Box not connected, kept here only');
} else {
  // Bets taken before Box was connected are filed now.
  if (shelf) for (const b of bets) if (!b.fileId) { b.fileId = await shelf.file(`slip-${String(b.no).padStart(3, '0')}.txt`, b.slip); db.set('owner-bets', bets); }
  const r = await morningRound({ bets, today }, { activityOf, readCopy: async b => { if (!shelf || !b.fileId) throw new Error('Box is not connected'); return shelf.read(b.fileId); } });
  r.at = new Date().toISOString(); db.set('morning', r);
  if (shelf) await shelf.file(`morning-${r.at.slice(0, 19).replace(/:/g, '')}.json`, JSON.stringify(r, null, 1)).catch(e => console.log('report not filed:', e.message));
  console.log(JSON.stringify(r));
}
