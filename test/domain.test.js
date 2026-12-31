import test from 'node:test'; import assert from 'node:assert/strict';
import { readRule, chancesBetween, judge } from '../src/domain/rules.js';
import { price, toOdds } from '../src/domain/odds.js';
import { writeSlip, sealOf, checkSlip, settle } from '../src/domain/slip.js';
import { backtest } from '../src/domain/house.js';
const days = (from, to, f) => { const m = new Map(); for (let t = Date.parse(from); t <= Date.parse(to); t += 864e5) { const d = new Date(t).toISOString().slice(0, 10); m.set(d, f(d, new Date(t).getUTCDay())); } return m; };

test('AC1 Sundays only, kept when quiet', () => {
  const r = readRule("I'll take Sundays off"); assert.equal(r.id, 'rest-sunday');
  const c = chancesBetween(r, '2027-01-01', '2027-01-31');
  assert.deepEqual(c.map(x => x.from), ['2027-01-03', '2027-01-10', '2027-01-17', '2027-01-24', '2027-01-31']);
  const m = days('2027-01-01', '2027-01-31', (d) => d === '2027-01-10' ? 3 : 0);
  assert.deepEqual(judge(r, c, m).map(x => x.kept), [true, false, true, true, true]);
});
test('AC2 whole weeks only', () => {
  const r = readRule('ship something every week'); assert.equal(r.id, 'ship-weekly');
  const c = chancesBetween(r, '2027-01-01', '2027-01-31');
  assert.deepEqual(c.map(x => x.from), ['2027-01-04', '2027-01-11', '2027-01-18', '2027-01-25']);
});
test('AC3 daily and weekends', () => {
  assert.equal(readRule('Code every day').id, 'ship-daily');
  assert.equal(chancesBetween(readRule('take weekends off'), '2027-01-01', '2027-01-10').length, 4);
});
test('AC4 unknown has no rule; negations and look-alikes do not match', () => {
  for (const t of ['eat fewer biscuits', '', 'stop taking Sundays off', 'call mum every week', 'call mum every Sunday', 'work every Sunday', "I won't code every day", 'read a book about weekends'])
    assert.equal(readRule(t), null, t);
  const p = price(null, 5); assert.equal(p.basis, 'study'); assert.equal(p.chance, 0.888); assert.equal(p.odds, '1/8');
});
test('AC5 price and ladder', () => {
  const p = price({ kept: 31, chances: 52 }, 5);
  assert.ok(Math.abs(p.chance - (32 / 54) ** 5) < 1e-12); assert.equal(p.basis, 'record');
  assert.equal(toOdds(0.5), '1/1'); assert.equal(toOdds(1e-9), '1000/1'); assert.match(toOdds(0.95), /^1\/(16|20)$/);
  let last = Infinity; for (let x = 0.001; x < 1; x += 0.001) { const [a, b] = toOdds(x).split('/').map(Number); assert.ok(a / b <= last); last = a / b; }
});
test('AC6 pencil', () => {
  const s = writeSlip({ no: 7, promise: "I'll take Sundays off", stake: 20, odds: '12/1', from: '2027-01-01', to: '2027-01-31', record: { kept: 31, chances: 52 } });
  const seal = sealOf(s);
  assert.equal(checkSlip(s, seal, s).state, 'clean');
  assert.equal(checkSlip(s, seal, s.replace(/\n/g, '\r\n') + '\n').state, 'clean');
  const c = checkSlip(s, seal, s.replace('Sundays off', 'some Sundays off')); assert.equal(c.state, 'pencilled');
  assert.equal(c.changes.length, 1); assert.match(c.changes[0].was, /take Sundays/); assert.match(c.changes[0].now, /some Sundays/);
  assert.equal(checkSlip(s, seal, null).state, 'missing');
  assert.throws(() => checkSlip(s.replace('20', '21'), seal, s), /seal/);
});
test('slip text cannot be faked with a newline', () => {
  const s = writeSlip({ no: 1, promise: 'a\nODDS     1000/1', stake: 1, odds: '1/1', from: '2027-01-01', to: '2027-01-31', record: null });
  assert.equal(s.split('\n').filter(l => l.startsWith('ODDS')).length, 1);
});
test('AC7 settle', () => {
  const r = readRule('take Sundays off'); const quiet = days('2027-01-01', '2027-02-05', () => 0);
  assert.equal(settle(r, '2027-01-01', '2027-01-31', quiet, '2027-01-19').state, 'running');
  assert.equal(settle(r, '2027-01-01', '2027-01-31', quiet, '2027-01-31').state, 'running');
  assert.equal(settle(r, '2027-01-01', '2027-01-31', quiet, '2027-02-01').state, 'won');
  quiet.set('2027-01-10', 2); const l = settle(r, '2027-01-01', '2027-01-31', quiet, '2027-01-19');
  assert.equal(l.state, 'lost'); assert.equal(l.brokenOn, '2027-01-10');
  const gap = days('2027-01-01', '2027-02-05', () => 0); gap.delete('2027-01-17');
  assert.equal(settle(r, '2027-01-01', '2027-01-31', gap, '2027-02-01').state, 'unknown');
});
test('AC8 backtest never looks ahead', () => {
  const m = days('2026-01-01', '2026-12-31', (d, w) => w === 0 && d < '2026-07-01' ? 0 : 1);
  const a = backtest(readRule('take Sundays off'), m, 2026);
  const m2 = new Map(m); for (const k of m2.keys()) if (k >= '2026-09-01') m2.set(k, 0);
  const b = backtest(readRule('take Sundays off'), m2, 2026);
  assert.deepEqual(a.months.slice(0, 7).map(x => x.chance), b.months.slice(0, 7).map(x => x.chance));
  assert.equal(a.months.length, 11); assert.ok(a.brier >= 0 && a.brier <= 1);
});

import { winnings } from '../src/domain/odds.js';
test('winnings are whole strands on top of the stake', () => { assert.equal(winnings(10, '11/1'), 110); assert.equal(winnings(10, '2/5'), 4); assert.equal(winnings(1, '4/5'), 0); });
