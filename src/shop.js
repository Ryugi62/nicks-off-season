// What happens at the counter. Everything outside is passed in.
import { readRule, recordOf, chancesBetween, addDays } from './domain/rules.js';
import { price, winnings } from './domain/odds.js';
import { writeSlip, sealOf, checkSlip, settle } from './domain/slip.js';
import { backtest } from './domain/house.js';
import { stock } from './adapters/patter.js';

export const SEASON = { from: '2027-01-01', to: '2027-01-31', formFrom: '2026-01-01', formTo: '2026-12-31', year: 2026 };
export const HAND = 40; // strands of tinsel every customer starts with

export async function takeBet({ promise, name, no, stake = 10 }, { activityOf, heckle }) {
  const text = String(promise ?? '').replace(/\s+/g, ' ').trim();
  if (!text || text.length > 90) throw Object.assign(new Error('A promise needs 1 to 90 characters.'), { code: 'bad-promise' });
  if (!Number.isInteger(stake) || stake < 1 || stake > HAND) throw Object.assign(new Error(`Stake 1 to ${HAND} strands.`), { code: 'bad-stake' });
  let rule = readRule(text);
  const said = await heckle(text);
  let readAs = null;
  if (!rule && said.sameAs) { rule = readRule(said.sameAs); readAs = said.sameAs; }
  let record = null, activity = null, trouble = null;
  if (rule && name) {
    try { activity = await activityOf(name, SEASON.formFrom, SEASON.formTo); record = recordOf(rule, SEASON.formFrom, SEASON.formTo, activity); }
    catch (e) { trouble = e.code ?? 'down'; }
  }
  const left = rule ? chancesBetween(rule, SEASON.from, SEASON.to).length : null;
  const p = price(record, left);
  const slip = writeSlip({ no, promise: text, stake, odds: p.odds, from: SEASON.from, to: SEASON.to, record });
  const house = activity ? backtest(rule, activity, SEASON.year) : null;
  return { no, promise: text, rule: rule?.id ?? null, readAs, name: record ? name : null, record, left, stake, wins: winnings(stake, p.odds), price: p, slip, seal: sealOf(slip), house, trouble, line: said.line ?? stock('slip', no), lineBy: said.line ? 'model' : 'stock' };
}

/** Morning round: compare each slip with its Box copy, then settle from the record. */
export async function morningRound({ bets, today }, { readCopy, activityOf }) {
  const out = [];
  for (const b of bets) {
    const row = { no: b.no, promise: b.promise, odds: b.price.odds, stake: b.stake, wins: b.wins, record: b.record, chance: b.price.chance };
    try { const c = checkSlip(b.slip, b.seal, await readCopy(b)); row.copy = c.state; row.changes = c.changes; }
    catch (e) { row.copy = 'unread'; row.why = e.message; }
    const rule = b.rule ? readRule(b.readAs ?? b.promise) : null;
    if (!rule || !b.name) row.result = { state: 'by-hand' };
    else if (today <= SEASON.from) row.result = settle(rule, SEASON.from, SEASON.to, new Map(), today);
    else try { row.result = settle(rule, SEASON.from, SEASON.to, await activityOf(b.name, SEASON.from, addDays(today, -1)), today); }
    catch { row.result = { state: 'unknown' }; }
    row.tinsel = row.result.state === 'won' ? b.wins : row.result.state === 'lost' ? -b.stake : null;
    // The favourite was wrong: the shop thought it likely and it broke, or unlikely and it held.
    row.shopRight = row.tinsel === null ? null : (b.price.chance >= 0.5) === (row.result.state === 'won');
    out.push(row);
  }
  return { day: today, rows: out };
}
