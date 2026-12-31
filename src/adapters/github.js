// The public contribution calendar. No key, no login, public counts only.
export const NAME = /^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i;

export function parseCalendar(html) {
  const day = new Map([...html.matchAll(/data-date="(\d{4}-\d\d-\d\d)"[^>]*?id="([^"]+)"/g)].map(m => [m[2], m[1]]));
  const out = new Map();
  for (const m of html.matchAll(/<tool-tip[^>]*for="([^"]+)"[^>]*>([^<]+)</g)) {
    const d = day.get(m[1]); if (!d) continue;
    const n = /^No /.test(m[2]) ? 0 : Number(m[2].match(/^[\d,]+/)?.[0].replace(/,/g, ''));
    if (Number.isFinite(n)) out.set(d, n);
  }
  return out;
}
export async function activityOf(name, from, to, get = fetch) {
  if (!NAME.test(name)) throw Object.assign(new Error('not a GitHub name'), { code: 'bad-name' });
  const r = await get(`https://github.com/users/${name}/contributions?from=${from}&to=${to}`, { signal: AbortSignal.timeout(8000) });
  if (r.status === 404) throw Object.assign(new Error('no such GitHub name'), { code: 'no-user' });
  if (!r.ok) throw Object.assign(new Error('GitHub is not answering'), { code: 'down' });
  const m = parseCalendar(await r.text());
  if (!m.size) throw Object.assign(new Error('GitHub sent a page we cannot read'), { code: 'down' });
  return m;
}
