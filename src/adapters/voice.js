import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
/** Nick's voice, through the Deepgram connector. Each line is bought once and kept. */
export function voice({ base, dir, allowed, get = fetch }) {
  mkdirSync(dir, { recursive: true });
  return async text => {
    const p = join(dir, createHash('sha256').update(text).digest('hex').slice(0, 24) + '.mp3');
    if (existsSync(p)) return readFileSync(p);
    if (!base || !allowed()) return null;
    const r = await get(`${base}/v1/speak?model=aura-2-draco-en`, { method: 'POST', signal: AbortSignal.timeout(15000), headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text }) });
    if (!r.ok || !/^audio\//.test(r.headers.get('content-type') ?? '')) return null;
    const b = Buffer.from(await r.arrayBuffer()); writeFileSync(p, b); return b;
  };
}
