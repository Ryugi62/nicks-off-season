import { addDays, chancesBetween, recordOf } from './rules.js';
import { price } from './odds.js';
import { settle } from './slip.js';

/** Re-price each month from February using only the days before it, then see what happened. */
export function backtest(rule, activity, year) {
  const months = [];
  for (let m = 2; m <= 12; m++) {
    const from = `${year}-${String(m).padStart(2, '0')}-01`;
    const next = m === 12 ? `${year + 1}-01-01` : `${year}-${String(m + 1).padStart(2, '0')}-01`;
    const to = addDays(next, -1);
    const record = recordOf(rule, `${year}-01-01`, addDays(from, -1), activity);
    const p = price(record, chancesBetween(rule, from, to).length);
    const { state } = settle(rule, from, to, activity, next);
    if (state !== 'won' && state !== 'lost') continue;
    const kept = state === 'won';
    months.push({ month: from.slice(0, 7), chance: p.chance, odds: p.odds, kept, houseRight: (p.chance >= 0.5) === kept });
  }
  const brier = months.length ? months.reduce((s, x) => s + (x.chance - (x.kept ? 1 : 0)) ** 2, 0) / months.length : null;
  return { months, brier, right: months.filter(x => x.houseRight).length };
}
