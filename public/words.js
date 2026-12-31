// Which words changed between the slip that was signed and the one that came back.
const key = w => w.toLowerCase().replace(/[’‘]/g, "'").replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '') || w;
/** Each side is a list of [word, changed]. A comma or a capital alone is not a changed word. */
export function compare(was, now) {
  const A = was.trim().split(/\s+/).filter(Boolean), B = now.trim().split(/\s+/).filter(Boolean), m = A.length, n = B.length;
  const same = (i, j) => key(A[i]) === key(B[j]), L = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
  for (let i = m - 1; i >= 0; i--) for (let j = n - 1; j >= 0; j--) L[i][j] = same(i, j) ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const a = [], b = []; let i = 0, j = 0;
  while (i < m || j < n) {
    if (i < m && j < n && same(i, j)) { a.push([A[i++], false]); b.push([B[j++], false]); }
    else if (j < n && (i >= m || L[i][j + 1] > L[i + 1][j])) b.push([B[j++], true]);
    else a.push([A[i++], true]);
  }
  return [a, b];
}
/** The word to put in lights: the first changed one, or nothing. */
export const lit = side => { const w = side.find(x => x[1]); return w ? key(w[0]) : ''; };
/** A tempting way to soften a promise. */
export const soften = t => /\bevery (?:single )?one of\b/i.test(t) ? t.replace(/\bevery (?:single )?one of\b/i, 'most of')
  : /\bevery\b/i.test(t) ? t.replace(/\bevery (?:single )?(\w+)\b/i, (_, w) => `most ${w}s`)
  : /\btake (?=(?:my |the )?\w+ off)/i.test(t) ? t.replace(/\btake (?:my |the )?/i, 'take most ') : `mostly ${t}`;
