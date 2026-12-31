// Which connectors this Sprite may use. Keys stay with the gateway; nothing here ever sees one.
const LIST = 'http://sprite.internal/v1/gateway/list';
export async function connectors(get = fetch) {
  try {
    const r = await get(LIST, { signal: AbortSignal.timeout(4000) });
    if (!r.ok) return {};
    const out = {};
    for (const c of (await r.json()).connections ?? []) {
      const url = c.gateway_base_url ?? '';
      for (const k of ['box', 'deepgram']) if (url.includes(`/gateway/${k}/`)) out[k] = url;
      if (url.includes('/gateway/custom_api/')) out.gemini = url;
    }
    return out;
  } catch { return {}; }
}
