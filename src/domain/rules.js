// Which promises can be checked against an activity record, and how.
const DAY = 864e5;
export const iso = t => new Date(t).toISOString().slice(0, 10);
export const addDays = (d, n) => iso(Date.parse(d) + n * DAY);
const weekday = d => new Date(Date.parse(d)).getUTCDay();

const NAMES = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
const PRE = "(?:i(?:'ll| will| want to| am going to|'m going to) )?";
const MAKE = '(?:ship|code|commit|build|push|write code)';
const END = '(?: (?:in 2027|this year|this january|in january))?[.!]?$';
const REST = new RegExp(`^${PRE}(?:take|keep) (?:(?:my|the|every) )?(${NAMES.join('|')}|weekend)s? off${END}`);
const WEEKLY = new RegExp(`^${PRE}${MAKE}(?: (?:something|code|anything))? (?:every|each) week${END}`);
const DAILY = new RegExp(`^${PRE}${MAKE}(?: (?:something|code|anything))? (?:every|each) day${END}`);

export function readRule(text) {
  const t = String(text ?? '').toLowerCase().replace(/[’‘]/g, "'").replace(/\s+/g, ' ').trim();
  const rest = t.match(REST);
  if (rest) {
    const on = rest[1] === 'weekend' ? [0, 6] : [NAMES.indexOf(rest[1])];
    return { id: `rest-${rest[1]}`, unit: 'day', on, wants: 'quiet' };
  }
  if (WEEKLY.test(t)) return { id: 'ship-weekly', unit: 'week', wants: 'busy' };
  if (DAILY.test(t)) return { id: 'ship-daily', unit: 'day', on: [0, 1, 2, 3, 4, 5, 6], wants: 'busy' };
  return null;
}

/** Every chance to keep or break the promise, first and last day included. */
export function chancesBetween(rule, from, to) {
  const out = [];
  for (let d = from; d <= to; d = addDays(d, 1)) {
    if (rule.unit === 'day' && rule.on.includes(weekday(d))) out.push({ from: d, to: d });
    if (rule.unit === 'week' && weekday(d) === 1 && addDays(d, 6) <= to) out.push({ from: d, to: addDays(d, 6) });
  }
  return out;
}

/** activity: Map of day -> count. A day we have no number for makes the chance unknown (kept: null). */
export function judge(rule, chances, activity) {
  return chances.map(c => {
    let sum = 0, gap = false;
    for (let d = c.from; d <= c.to; d = addDays(d, 1)) { const n = activity.get(d); if (n === undefined) gap = true; else sum += n; }
    if (sum > 0) return { ...c, count: sum, kept: rule.wants === 'busy' };
    return { ...c, count: sum, kept: gap ? null : rule.wants === 'quiet' };
  });
}

export function recordOf(rule, from, to, activity) {
  const known = judge(rule, chancesBetween(rule, from, to), activity).filter(c => c.kept !== null);
  return { kept: known.filter(c => c.kept).length, chances: known.length };
}
