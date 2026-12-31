import { esc, bulb, known, nick, tinsel, scr } from './draw.js';
import { compare, lit, soften } from './words.js';

const HAND = 40, OWNER = 'Ryugi62';
const $ = q => document.querySelector(q), a = $('#a');
const D = { at: 'write', promise: 'take Sundays off', name: OWNER, stake: 10, bet: null, now: '', check: null, shop: null, fault: null, busy: false };
const strands = n => `${n.toLocaleString('en')} ${n === 1 ? 'strand' : 'strands'}`;
const COUNTED = {
  'rest-sunday': ['Sundays off', 'Sundays off'], 'rest-saturday': ['Saturdays off', 'Saturdays off'], 'rest-weekend': ['weekend days off', 'weekend days off'],
  'ship-weekly': ['weeks with something shipped', 'full weeks'], 'ship-daily': ['days with something shipped', 'days'],
};
// Oscarsson et al. 2020, Table 3. Both figures are shares of the people who answered, not of everyone who started.
const STRANGERS = "Of the strangers who answered a study at the end of January, 89% said they were mostly sticking to theirs. By December it was 55%.";
const form = b => `${b.record.kept} of ${b.record.chances} ${COUNTED[b.rule]?.[0] ?? 'kept'}`;
const month = m => new Date(`${m}-15T00:00Z`).toLocaleString('en', { month: 'long', timeZone: 'UTC' });
const day = d => new Date(`${d}T00:00Z`).toLocaleString('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' });

/* ---- parts ---- */
const btn = (act, text, cls = 'alt') => `<button type="button" class="${cls}" data-act="${act}">${text}</button>`;
const hear = kind => D.shop && !D.shop.connected.deepgram ? '' : `<button type="button" class="alt" data-act="hear" data-kind="${kind}">Hear Nick</button>`;
const acts = (...b) => `<div class="act">${b.join('')}</div>`;
const line = (r, lamp, c, small, z, wrong) => `<div class="t"><i>${r.no}</i>${bulb(lamp, { min: 31, c })}<div><b>${esc(r.promise)}</b><small class="${wrong ? 'wr' : ''}">${small}</small></div><div class="z">${z}</div></div>`;
const stepper = () => `<div class="step" role="group" aria-label="Tinsel to stake"><button type="button" data-k="-1" aria-label="One strand less">−</button><output><b data-stake>${D.stake}</b> <span data-unit>${D.stake === 1 ? 'strand' : 'strands'}</span><br>of tinsel</output><button type="button" data-k="1" aria-label="One strand more">+</button></div>`;
const lampWord = (w, side) => !w ? bulb('', { min: 43, label: 'nothing changed on this side' }) : bulb(known(w) ? w.slice(0, 9) : '???', { min: 43, c: side === 'now' ? '#ff4a3a' : '#ffb21a', label: w });
const words = side => side.map(([w, ch]) => ch ? `<mark>${esc(w)}</mark>` : esc(w)).join(' ');

/* ---- what is on the board. Each returns [heading, board, front panel] ---- */
const S = {
  write: () => ['Now taking resolutions',
    `<div class="main"><div>${bulb('?/?', { min: 25, label: 'No price yet' })}<p class="why"><b>Say it out loud and I'll put it in lights.</b> Your past sets the price.</p></div>
     <div><p class="cap">Already on: my first customer, @${OWNER}</p><div class="tt">${(D.shop?.book ?? []).map(b => line(b, b.odds, '#ffb21a', b.record ? form(b) : 'no record', b.stake)).join('')}</div></div></div>`,
    `<form data-form="bet"><label for="r">I solemnly swear to</label><textarea id="r" name="r" rows="1" maxlength="90" required autocomplete="off">${esc(D.promise)}</textarea>
     <div class="act">${stepper()}<div class="who"><label for="n">Count whose year? GitHub name</label><input id="n" name="n" maxlength="39" value="${esc(D.name)}" placeholder="blank = no record" autocomplete="off" autocapitalize="none" spellcheck="false"></div><button class="go">LIGHT IT UP</button></div></form>`],

  slip: () => { const b = D.bet, all = COUNTED[b.rule]?.[1], study = b.price.basis === 'study';
    return [`Slip ${b.no}`,
      `<div class="main"><div><p class="race">${esc(b.promise)}</p>${bulb(b.price.odds, { min: 25, label: b.price.odds.replace('/', ' to ') })}
       <p class="why">${study ? `<b>${b.price.odds}, house price.</b> No record, so you get what strangers get: 89% of those who answered a study said theirs was mostly holding on 31\u00a0January.`
        : `<b>${b.price.odds} ${b.price.chance < .5 ? 'against you' : 'and I think you will'}.</b> @${esc(b.name)} managed ${form(b)} in 2026. ${b.left === 1 ? 'It only takes one' : `Keep all ${b.left} ${all} this January`} or I win.`}</p>
       ${b.readAs ? `<p class="say">I read that as “${esc(b.readAs)}”.</p>` : ''}<p class="say">“${esc(b.line)}”</p></div>
       <div class="ticket"><div class="n">${`<span>${String(b.no).slice(-3)}</span>`.repeat(3)}</div><div><h3>Off-Season Nick</h3><p class="q">${esc(b.promise)}</p><div class="o">${b.price.odds}</div><p><b>${strands(b.stake)} of tinsel on</b><br>Keep it all January: ${strands(b.wins)} more</p></div><div class="n">${`<span>${String(b.no).slice(-3)}</span>`.repeat(3)}</div></div></div>`,
      `<form data-form="check"><label for="r">Go on. Make it easier. I'm not looking.</label><textarea id="r" name="r" rows="1" maxlength="200" autocomplete="off">${esc(D.now || soften(b.promise))}</textarea>
       ${acts('<button class="go">SLIP IT BACK</button>', hear('slip'), btn('write', 'Write another'))}</form>`]; },

  caught: () => { const b = D.bet, [x, y] = compare(b.promise, D.now);
    return [`Slip ${b.no}: pencil found`,
      `<div class="two"><div><h3>What you swore</h3>${lampWord(lit(x), 'was')}<p>${words(x)}</p><small>Locked in the booth. Seal ${b.seal.slice(0, 8)}.</small></div>
       <div class="bad"><h3>What it says now</h3>${lampWord(lit(y), 'now')}<p>${words(y)}</p><small>The copy you can reach.</small></div></div>
       <p class="shout">I kept the carbon.</p><p class="sub">The first slip stands, at ${b.price.odds}. Want it easier? Write a new one.</p>`,
      acts(btn('book', "SEE THIS MORNING'S BOOK", 'go'), hear('pencil'), btn('write', 'Write a new one'))]; },

  book: () => { const { book = [], morning: m } = D.shop, row = n => m?.rows.find(r => r.no === n), sun = book.find(b => b.house) , h = sun?.house;
    const COPY = { clean: 'Slip untouched.', pencilled: 'Pencil on the slip!', missing: 'Slip has gone!', unread: "Couldn't read the slip." };
    const settled = book.map(b => { const r = row(b.no), s = r?.result.state, copy = COPY[r?.copy] ?? '';
      const [lamp, c, z] = s === 'won' ? ['KEPT', '#4dff7c', `+${b.wins}`] : s === 'lost' ? ['MISS', '#ff4a3a', `−${b.stake}`] : [b.odds, '#ffb21a', b.stake];
      const small = s === 'lost' ? `Broke on ${day(r.result.brokenOn)}. Price was ${b.odds}.` : s === 'won' ? `Price was ${b.odds}.` : r?.result.chances ? `${r.result.over} of ${r.result.chances} done. Still running.` : 'Still running.';
      return line(b, lamp, c, `${small} ${copy}`, z, r?.copy !== 'clean' || (r?.shopRight === false)); }).join('');
    const wrong = h ? h.months.filter(x => !x.houseRight) : [], right = h ? h.months.filter(x => x.houseRight) : [];
    const tick = x => `<li class="${x.houseRight ? '' : 'wr'}"><b>${month(x.month)}</b> ${x.odds}, ${x.kept ? 'kept' : 'missed'}</li>`;
    return [m ? `Book settled ${day(m.at.slice(0, 10))}, ${m.at.slice(11, 16)} UTC` : 'The book',
      `<div class="main"><div><p class="cap">@${OWNER}'s slips for January</p><div class="tt">${settled}</div><p class="say">I wake up every morning, check these against my carbons, and go back to sleep.</p></div>
       ${h ? `<div>${bulb(`${wrong.length}/${h.months.length}`, { min: 31, c: '#ff4a3a', label: `${wrong.length} of ${h.months.length}` })}<p class="shout sm">Months I got wrong</p><p class="sub">“${esc(sun.promise)}”, 2026 replayed. Each price saw only the days before it.</p><ul class="mo">${wrong.map(tick).join('')}${right.map(tick).join('')}</ul></div>` : ''}</div>`,
      acts(btn('write', 'WRITE YOUR OWN', 'go'), D.bet ? btn('slip', `Back to slip ${D.bet.no}`) : '')]; },

  // Everything that can go wrong uses one frame: a word in lights, why, and what to press.
  fault: () => { const f = D.fault; return [f.h, `<div class="main one"><div>${bulb(f.w, { min: 43, dead: f.dead ?? 0, c: f.c ?? '#ff8a1a', label: f.w })}<p class="why big"><b>${f.b}</b> ${f.p}</p></div></div>`, acts(...f.a)]; },
};
const house = 'TAKE THE HOUSE PRICE';
const FAULTS = {
  'no-user': () => ({ h: 'Never heard of them', w: 'WHO?', b: `GitHub has nobody called “${esc(D.name)}”.`, p: 'Check the spelling, or take the price I give strangers.', a: [btn('write', 'FIX THE NAME', 'go'), btn('slip', 'Take the house price')] }),
  'bad-name': () => FAULTS['no-user'](),
  down: () => ({ h: 'No word from the records', w: 'NO LINE', dead: 4, b: "GitHub isn't answering, so I can't count your year.", p: 'Your words are safe. Try again in a minute, or take the price I give strangers.', a: [btn('again', 'TRY THE RECORDS AGAIN', 'go'), btn('slip', 'Take the house price')] }),
  uncounted: () => ({ h: "Can't count that one", w: D.bet.price.odds, c: '#ffb21a', b: 'House price.', p: "I can count Sundays, Saturdays or weekends off, and shipping every week or every day. For anything else I'd have to believe you. " + STRANGERS, a: [btn('slip', house, 'go'), btn('write', 'Swear something else')] }),
  nameless: () => ({ h: 'Never seen you before', w: D.bet.price.odds, c: '#ffb21a', b: 'House price.', p: STRANGERS + " Give me a GitHub name and I'll price you on your own year.", a: [btn('slip', house, 'go'), btn('write', 'Add a GitHub name')] }),
  shut: () => ({ h: 'Shutter down', w: 'NO LINE', dead: 4, b: "I didn't get that.", p: 'Your words are safe and no tinsel was taken.', a: [btn('again', 'TRY AGAIN', 'go'), btn('write', 'Back to the counter')] }),
  gone: () => ({ h: 'Slip not found', w: 'GONE', b: "I can't find that slip.", p: 'I only keep the last 300. Write it again and it costs you nothing.', a: [btn('write', 'WRITE IT AGAIN', 'go')] }),
  torn: () => ({ h: `Slip ${D.bet.no}: torn up`, w: 'GONE', c: '#ff4a3a', b: 'Tearing it up is still editing.', p: `I kept the carbon. It says “${esc(D.bet.promise)}”, at ${D.bet.price.odds}, and it stands.`, a: [btn('book', "SEE THIS MORNING'S BOOK", 'go'), btn('slip', 'Put it back')] }),
  honest: () => ({ h: `Slip ${D.bet.no}: untouched`, w: 'CLEAN', c: '#4dff7c', b: 'Not a word out of place.', p: "I'm almost disappointed. Go back and change one.", a: [btn('slip', 'TRY HARDER', 'go'), btn('book', "See this morning's book")] }),
};

/* ---- moving about ---- */
function render(focus) {
  const [h, b, f] = S[D.at](), on = D.bet && D.at !== 'write' ? HAND - D.bet.stake : HAND;
  a.innerHTML = `<div class="awn"><h1><span class="chip">${nick()}</span>Nick's Off-Season</h1></div><div class="only"><span>TINSEL ONLY. No money taken, ever.</span><span>Yours: ${strands(on)}</span></div>
    <main class="board s-${D.at}"><div class="lamps"></div><div class="hd"><h2 data-focus tabindex="-1">${h}</h2></div>${b}</main>
    <section class="front" aria-label="Counter">${tinsel(1280, ['#ffd21f', '#fff', '#36e0ff'])}${scr}<div class="desk"><div class="face">${nick()}</div><div>${f}</div></div></section>`;
  a.querySelectorAll('textarea').forEach(fit);
  if (focus) { scrollTo(0, 0); $('[data-focus]').focus({ preventScroll: true }); }
}
function go(at, fault) { hush(); D.at = at; D.fault = fault ? FAULTS[fault]() : null; history.pushState({ at, fault }, ''); render(true); }
addEventListener('popstate', e => { hush(); let { at = 'write', fault } = e.state ?? {}; if (at !== 'write' && at !== 'book' && !D.bet) at = 'write'; D.at = at; D.fault = fault && at === 'fault' ? FAULTS[fault]() : null; render(true); });
const fit = t => { t.style.height = 'auto'; t.style.height = `${t.scrollHeight + 8}px`; };

const ask = async (path, body) => { const r = await fetch(path, body ? { method: 'POST', body: JSON.stringify(body), signal: AbortSignal.timeout(30000) } : { signal: AbortSignal.timeout(30000) }); const j = await r.json(); if (!r.ok) throw Object.assign(new Error(j.error), { status: r.status, code: j.code }); return j; };
async function busy(text, work) {
  if (D.busy) return; D.busy = true;
  const b = a.querySelector('.go'), was = b?.textContent; if (b) { b.textContent = text; b.classList.add('wait'); } $('#say').textContent = text;
  try { await work(); } catch (e) { console.warn(e.message); go('fault', e.status === 404 ? 'gone' : 'shut'); }
  finally { D.busy = false; $('#say').textContent = ''; if (b?.isConnected) { b.textContent = was; b.classList.remove('wait'); } }
}
const bet = () => busy('COUNTING YOUR YEAR...', async () => {
  D.again = bet;
  const b = await ask('/api/bet', { promise: D.promise, name: D.name || null, stake: D.stake });
  D.bet = b; D.now = '';
  if (b.trouble) return go('fault', FAULTS[b.trouble] ? b.trouble : 'down');
  if (b.price.basis === 'study') return go('fault', b.rule ? 'nameless' : 'uncounted');
  go('slip');
});
const check = () => busy('CHECKING...', async () => {
  D.again = check;
  const text = D.now ? D.bet.slip.replace(/^PROMISE .*$/m, () => `PROMISE  ${D.now}`) : null;
  const c = await ask('/api/check', { id: D.bet.id, text });
  if (c.state === 'missing') return go('fault', 'torn');
  // Only a comma or a capital moved: the seal is broken, but there is no changed word to show.
  if (c.state === 'clean' || !compare(D.bet.promise, D.now).flat().some(w => w[1])) return go('fault', 'honest');
  go('caught');
});
async function book() { await busy('OPENING THE BOOK...', async () => { D.again = book; D.shop = await ask('/api/state'); go('book'); }); }

let tape = null;
function hush() { tape?.pause(); tape = null; }
function hearNick(b) {
  if (tape) { hush(); b.textContent = 'Hear Nick'; return; }
  const t = tape = new Audio(`/api/voice/${D.bet.id}/${b.dataset.kind}`), done = s => { if (tape === t) tape = null; if (b.isConnected) b.textContent = s; };
  b.textContent = 'Hush, Nick';
  t.onended = () => done('Hear Nick'); t.onerror = () => done("Nick's lost his voice today");
  t.play().catch(e => { if (e.name === 'NotAllowedError') done('Hear Nick'); });
}

document.addEventListener('click', e => {
  const k = e.target.closest('[data-k]'); if (k) { D.stake = Math.min(HAND, Math.max(1, D.stake + +k.dataset.k)); $('[data-stake]').textContent = D.stake; $('[data-unit]').textContent = D.stake === 1 ? 'strand' : 'strands'; return; }
  const b = e.target.closest('[data-act]'); if (!b || D.busy) return;
  const act = b.dataset.act;
  if (act === 'hear') hearNick(b); else if (act === 'book') book(); else if (act === 'again') D.again(); else go(act);
});
document.addEventListener('input', e => { if (e.target.name === 'r') { fit(e.target); if (D.at === 'write') D.promise = e.target.value; } if (e.target.name === 'n') D.name = e.target.value.trim(); });
document.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && e.target.name === 'r') { e.preventDefault(); e.target.form.requestSubmit(); } });
document.addEventListener('submit', e => {
  e.preventDefault(); const f = e.target, v = f.r.value.replace(/\s+/g, ' ').trim();
  if (f.dataset.form === 'check') { D.now = v; check(); return; }
  if (!v) { f.r.focus(); return; }
  D.promise = v; D.name = f.n.value.trim().replace(/^@/, ''); bet();
});
addEventListener('resize', () => a.querySelectorAll('textarea').forEach(fit));

history.replaceState({ at: 'write' }, ''); render();
ask('/api/state').then(s => { D.shop = s; if (D.at === 'write' && !D.busy) { const t = document.activeElement?.name; render(); if (t) $(`[name=${t}]`)?.focus(); } }).catch(() => {});
document.fonts?.ready.then(() => a.querySelectorAll('textarea').forEach(fit));
