import { mkdirSync, readFileSync, renameSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
export function store(dir) {
  mkdirSync(dir, { recursive: true });
  return {
    get(name, fallback) { const p = join(dir, `${name}.json`); return existsSync(p) ? JSON.parse(readFileSync(p, 'utf8')) : fallback; },
    set(name, v) { const p = join(dir, `${name}.json`); writeFileSync(`${p}.tmp`, JSON.stringify(v)); renameSync(`${p}.tmp`, p); },
  };
}
/** So many a day, counted on disk so a nap does not reset it. */
export const allowance = (db, name, max, today = () => new Date().toISOString().slice(0, 10)) => () => {
  const d = today(), c = db.get(`count-${name}`, {}); const n = c.day === d ? c.n : 0;
  if (n >= max) return false;
  db.set(`count-${name}`, { day: d, n: n + 1 }); return true;
};
