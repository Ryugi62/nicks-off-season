import { createHash } from 'node:crypto';
import { chancesBetween, judge } from './rules.js';

const oneLine = s => String(s).replace(/[\s\u0085\u2028\u2029]+/g, ' ').trim();
const tidy = s => String(s).replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').replace(/\n+$/, '');

export function writeSlip({ no, promise, stake, odds, from, to, record }) {
  return [
    "NICK'S OFF-SEASON", `SLIP     ${no}`, `PROMISE  ${oneLine(promise)}`, `RUNS     ${from} to ${to}`, `ODDS     ${odds}`,
    `STAKE    ${stake} strands of tinsel`,
    `FORM     ${record ? `kept ${record.kept} of ${record.chances} last time` : 'no form, first time in the shop'}`,
    'Not money. Never money.',
  ].join('\n');
}
export const sealOf = text => createHash('sha256').update(tidy(text)).digest('hex');

/** original + seal live on the Sprite; current is what the Box folder holds now. */
export function checkSlip(original, seal, current) {
  if (sealOf(original) !== seal) throw new Error('our own copy does not match its seal');
  if (current === null || current === undefined) return { state: 'missing', changes: [] };
  if (sealOf(current) === seal) return { state: 'clean', changes: [] };
  const a = tidy(original).split('\n'), b = tidy(current).split('\n'), changes = [];
  for (let i = 0; i < Math.max(a.length, b.length); i++) if (a[i] !== b[i]) changes.push({ line: i + 1, was: a[i] ?? '', now: b[i] ?? '' });
  return { state: 'pencilled', changes };
}

/** One broken chance loses. A chance counts only once its last day is over. */
export function settle(rule, from, to, activity, today) {
  const all = chancesBetween(rule, from, to);
  const over = judge(rule, all.filter(c => c.to < today), activity);
  const broken = over.find(c => c.kept === false);
  const base = { chances: all.length, over: over.length, kept: over.filter(c => c.kept).length };
  if (broken) return { ...base, state: 'lost', brokenOn: broken.to, count: broken.count };
  if (over.length < all.length) return { ...base, state: 'running' };
  return { ...base, state: over.some(c => c.kept === null) ? 'unknown' : 'won' };
}
