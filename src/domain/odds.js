// The price comes from counting, never from a model.
// No record: the slip runs through January, so use the study's January row (Table 3), not its one-year figure.
// 1,062 people asked on 31 January, 88.5% answered, 88.8% of those said they were by and large sticking to it.
export const STUDY = { chance: 0.888, source: 'https://doi.org/10.1371/journal.pone.0234097' };

export function price(record, left) {
  if (!record || record.chances === 0) return { chance: STUDY.chance, basis: 'study', odds: toOdds(STUDY.chance) };
  const each = (record.kept + 1) / (record.chances + 2);
  const chance = each ** left;
  return { chance, each, basis: 'record', odds: toOdds(chance) };
}

const LADDER = ['1/20', '1/16', '1/10', '1/8', '1/6', '1/5', '1/4', '2/7', '1/3', '2/5', '4/9', '1/2', '4/7', '4/6', '4/5', '10/11', '1/1',
  '11/10', '6/5', '5/4', '11/8', '6/4', '13/8', '7/4', '15/8', '2/1', '9/4', '5/2', '11/4', '3/1', '10/3', '7/2', '4/1', '9/2', '5/1', '11/2',
  '6/1', '13/2', '7/1', '15/2', '8/1', '9/1', '10/1', '11/1', '12/1', '14/1', '16/1', '20/1', '25/1', '33/1', '40/1', '50/1', '66/1', '80/1',
  '100/1', '150/1', '200/1', '250/1', '500/1', '1000/1'].map(s => { const [a, b] = s.split('/').map(Number); return { s, v: a / b }; });

/** Nearest price on the board, compared on a log scale. */
export function toOdds(chance) {
  const fair = (1 - chance) / chance;
  if (!(fair > 0)) return LADDER[0].s;
  return LADDER.reduce((best, x) => Math.abs(Math.log(x.v / fair)) < Math.abs(Math.log(best.v / fair)) ? x : best).s;
}

/** What a kept promise pays on top of the stake, whole strands only. */
export function winnings(stake, odds) { const [a, b] = odds.split('/').map(Number); return Math.floor(stake * a / b); }
