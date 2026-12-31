// The copy the customer can reach when Box is not connected: a plain text file on the Sprite.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, basename } from 'node:path';
export function counterShelf(dir) {
  mkdirSync(dir, { recursive: true });
  return {
    kind: 'counter',
    async file(name, text) { writeFileSync(join(dir, basename(name)), text); return basename(name); },
    async read(id) { try { return readFileSync(join(dir, basename(id)), 'utf8'); } catch (e) { if (e.code === 'ENOENT') return null; throw e; } },
  };
}
