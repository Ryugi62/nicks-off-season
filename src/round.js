// Run by a Sprites automation every morning. The owner's own bets only.
import { store } from './adapters/store.js'; import { connectors } from './adapters/gateway.js'; import { boxShelf } from './adapters/box.js'; import { counterShelf } from './adapters/counter.js';
import { activityOf } from './adapters/github.js'; import { heckle } from './adapters/patter.js'; import { morningRound, takeBet } from './shop.js';
import { fileURLToPath } from 'node:url'; import { join, dirname } from 'node:path';
const dir = process.env.NICK_DATA ?? join(dirname(fileURLToPath(import.meta.url)), '../data');
const db = store(dir), has = await connectors(), shelf = has.box ? boxShelf(has.box) : counterShelf(join(dir, 'counter'));
const today = new Date().toISOString().slice(0, 10);
const bets = db.get('owner-bets', []);
// A slip is put out once per shelf. After that the copy is the customer's to touch.
const putOut = async () => { for (const b of bets) if (b.filed?.in !== shelf.kind) { b.filed = { in: shelf.kind, id: await shelf.file(`slip-${String(b.no).padStart(3, '0')}.txt`, b.slip) }; db.set('owner-bets', bets); } };
const [cmd, promise, name, stake] = process.argv.slice(2);
if (cmd === 'bet') {
  const b = await takeBet({ promise, name, stake: Number(stake ?? 10), no: bets.length + 1 }, { activityOf, heckle: p => heckle(has.gemini, p) });
  bets.push(b); db.set('owner-bets', bets); await putOut(); console.log(b.slip, '\n', `copy in ${shelf.kind}`);
} else {
  await putOut();
  const r = await morningRound({ bets, today }, { activityOf, readCopy: b => shelf.read(b.filed.id) });
  r.at = new Date().toISOString(); db.set('morning', r);
  if (has.box) await shelf.file(`morning-${r.at.slice(0, 19).replace(/:/g, '')}.json`, JSON.stringify(r, null, 1)).catch(e => console.log('report not filed:', e.message));
  console.log(JSON.stringify(r));
}
