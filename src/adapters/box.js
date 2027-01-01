// Slips live in one Box folder, one text file each, so the customer can open them (and be tempted).
const FOLDER = "Nick's Off-Season";
export function boxShelf(base, get = fetch) {
  const call = async (path, opt = {}) => {
    const r = await get(base + path, { ...opt, signal: AbortSignal.timeout(15000) });
    if (!r.ok) throw Object.assign(new Error(`Box ${r.status}`), { status: r.status });
    return r;
  };
  const list = async id => {
    const all = [];
    for (let offset = 0; ;) {
      const j = await (await call(`/2.0/folders/${id}/items?fields=id,name,type,sha1&limit=500&offset=${offset}`)).json();
      all.push(...j.entries); offset += j.entries.length;
      if (!j.entries.length || offset >= j.total_count) return all;
    }
  };
  let folder;
  const open = async () => (await list('0')).find(x => x.type === 'folder' && x.name === FOLDER)?.id
    ?? (await (await call('/2.0/folders', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name: FOLDER, parent: { id: '0' } }) })).json()).id;
  // One look for the folder, shared by slips filed at the same moment. A failed look is not remembered.
  const home = () => folder ??= open().catch(e => { folder = undefined; throw e; });
  return {
    kind: 'box',
    async file(name, text) {
      const f = new FormData();
      f.set('attributes', JSON.stringify({ name, parent: { id: await home() } }));
      f.set('file', new Blob([text], { type: 'text/plain' }), name);
      return (await (await call('/upload/files/content', { method: 'POST', body: f })).json()).entries[0].id;
    },
    /** The customer's edit becomes a new version of the same file, so Box keeps the history. */
    async rewrite(id, name, text) {
      const f = new FormData();
      f.set('attributes', JSON.stringify({ name }));
      f.set('file', new Blob([text], { type: 'text/plain' }), name);
      await call(`/upload/files/${id}/content`, { method: 'POST', body: f });
    },
    async read(id) {
      try { return await (await call(`/2.0/files/${id}/content`)).text(); }
      catch (e) { if (e.status === 404) return null; throw e; }
    },
  };
}
