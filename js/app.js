import * as db from './db.js';
import { parseSummary } from './parse.js';

export const VERSION = 'v1.1';
export const BUILT = '2026-12-15';

const KIND = {
  trans: { name: 'Transfiguration', emb: 'zip' },
  curse: { name: 'Counter-curse', emb: 'cat' },
  incant: { name: 'Incantations', emb: 'mandrake' },
};
const ORDER = { trans: 0, curse: 1, incant: 2 };
const FIELDS = ['#C9B2E0', '#E7B53C', '#A9BC74', '#F2A184', '#9DB0EC'];
const PAIRS = [['#2A4EFC', '#FFE21A'], ['#FF5FA2', '#2FA85C'], ['#E8432E', '#E7B53C'], ['#0F8A86', '#FF5FA2'], ['#2A4EFC', '#FF5FA2']];
const ICON = {
  speak: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 7.5h3l4-3.5v12l-4-3.5H3z" fill="none" stroke="#141414" stroke-width="1.5" stroke-linejoin="round"/><path d="M13 7a4 4 0 0 1 0 6M15.5 4.5a7.5 7.5 0 0 1 0 11" fill="none" stroke="#141414" stroke-width="1.5" stroke-linecap="round"/></svg>',
  star: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 2.5l2.3 4.8 5.2.7-3.8 3.6.9 5.2L10 14.3l-4.6 2.5.9-5.2L2.5 8l5.2-.7z" fill="none" stroke="#141414" stroke-width="1.4" stroke-linejoin="round"/></svg>',
  x: '<svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true"><path d="M3 3l14 14M17 3L3 17" stroke="#141414" stroke-width="1.6"/></svg>',
};

const $app = document.getElementById('app');
let S = { issues: [], spells: [], gazette: [] };
let today = null; // the spell on the home print
let flipState = null;

/* ---------- utils ---------- */
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const h = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const pad2 = n => String(n).padStart(2, '0');
const hash = s => { let x = 2166136261; for (const c of String(s)) { x ^= c.charCodeAt(0); x = Math.imul(x, 16777619); } return x >>> 0; };
const rnd = seed => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const dObj = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const fmtLong = s => { const d = dObj(s); return `${WD[d.getDay()]} · ${d.getDate()} ${MON[d.getMonth()]} ${d.getFullYear()}`; };
const fmtShort = s => { const d = dObj(s); return `${d.getDate()} ${MON[d.getMonth()]}`; };
const localDate = (t = new Date()) => `${t.getFullYear()}-${pad2(t.getMonth() + 1)}-${pad2(t.getDate())}`;
const issueOf = sp => S.issues.find(i => i.id === sp.issueId);
const dayLabel = iss => iss && iss.day ? `Day ${pad2(iss.day)}` : (iss ? fmtShort(iss.date) : '');
const pairOf = sp => PAIRS[hash(sp.id) % PAIRS.length];

function inked(text, a, b, cls = '') {
  return `<span class="inked grain ${cls}" style="--ia:${a};--ib:${b}" data-t="${esc(text)}">${esc(text)}</span>`;
}
function toast(msg) {
  const t = h(`<div class="toast">${esc(msg)}</div>`); document.body.appendChild(t); setTimeout(() => t.remove(), 2200);
}
function speak(text) {
  try {
    const synth = window.speechSynthesis; if (!synth) return toast('No voice on this device');
    synth.cancel();
    const u = new SpeechSynthesisUtterance(text.replace(/[()]/g, ''));
    u.lang = 'en-US'; u.rate = 0.92;
    const v = synth.getVoices().find(v => /en-US/i.test(v.lang) && /Samantha|Ava|Allison|Google US/i.test(v.name)) || synth.getVoices().find(v => /^en/i.test(v.lang));
    if (v) u.voice = v;
    synth.speak(u);
  } catch (e) { toast('No voice on this device'); }
}
function speakText(sp) { return sp.type === 'curse' ? sp.front.split('\n').join('. ') : sp.front; }

/* ---------- data ---------- */
async function load() {
  const [issues, spells, gazette] = await Promise.all([db.all('issues'), db.all('spells'), db.all('gazette')]);
  issues.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  spells.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  gazette.sort((a, b) => (b.date || '').localeCompare(a.date || '') || b.createdAt - a.createdAt);
  S = { issues, spells, gazette };
}
function weight(sp, now) {
  const age = (now - (sp.createdAt || now)) / 864e5;
  let w = age < 3 ? 4 : age < 10 ? 2.2 : 1;
  if (sp.star) w *= 2.5;
  if (sp.known) w *= 0.12;
  w /= 1 + 0.35 * (sp.seen || 0);
  if (sp.lastSeen && now - sp.lastSeen < 10 * 60e3) w *= 0.15;
  return w;
}
function draw(n, exclude = new Set()) {
  const now = Date.now();
  const pool = S.spells.filter(s => !exclude.has(s.id)).map(s => ({ s, w: weight(s, now) }));
  const out = [];
  while (out.length < n && pool.length) {
    const tot = pool.reduce((a, p) => a + p.w, 0); let r = Math.random() * tot, i = 0;
    for (; i < pool.length - 1; i++) { r -= pool[i].w; if (r <= 0) break; }
    out.push(pool[i].s); pool.splice(i, 1);
  }
  return out;
}
async function markSeen(sp) {
  sp.seen = (sp.seen || 0) + 1; sp.lastSeen = Date.now();
  await db.put('spells', sp);
}
function pickToday(force) {
  if (!S.spells.length) { today = null; return; }
  if (!force && today && S.spells.some(s => s.id === today.id)) { today = S.spells.find(s => s.id === today.id); return; }
  today = draw(1)[0]; if (today) markSeen(today);
}

/* ---------- sheets ---------- */
function openSheet(inner, onClose) {
  const scrim = h('<div class="scrim"></div>');
  const sheet = h(`<div class="sheet" role="dialog" aria-modal="true"></div>`);
  sheet.appendChild(typeof inner === 'string' ? h(`<div>${inner}</div>`) : inner);
  document.body.append(scrim, sheet);
  requestAnimationFrame(() => { scrim.classList.add('show'); sheet.classList.add('show'); });
  const close = () => { scrim.classList.remove('show'); sheet.classList.remove('show'); setTimeout(() => { scrim.remove(); sheet.remove(); }, 280); onClose && onClose(); };
  scrim.onclick = close;
  return { sheet, close };
}
function confirmSheet(title, yes, fn) {
  const { sheet, close } = openSheet(`<h3>${esc(title)}</h3><div class="acts"><button class="btn" data-y>${esc(yes)}</button><button class="chip" data-n>Keep it</button></div>`);
  sheet.querySelector('[data-y]').onclick = () => { close(); fn(); };
  sheet.querySelector('[data-n]').onclick = close;
}

function menuSheet() {
  const { sheet, close } = openSheet(`<div class="menu">
    <button data-a="paste">Paste today’s notes <span>→</span></button>
    <button data-a="gaz">Add to the Gazette <span>→</span></button>
    <button data-a="backup">Backup <span>↓</span></button>
    <button data-a="restore">Restore <span>↑</span></button>
  </div><div class="ver">ZINE ${VERSION} · ${BUILT} · KEPT OFFLINE, ON THIS DEVICE</div>`);
  sheet.querySelector('[data-a=paste]').onclick = () => { close(); setTimeout(pasteSheet, 300); };
  sheet.querySelector('[data-a=gaz]').onclick = () => { close(); location.hash = '#/gazette'; setTimeout(pickGazette, 350); };
  sheet.querySelector('[data-a=backup]').onclick = () => { close(); doBackup(); };
  sheet.querySelector('[data-a=restore]').onclick = () => { close(); doRestore(); };
}

function pasteSheet() {
  const wrap = h(`<div><h3>Paste today’s notes</h3>
    <textarea placeholder="Paste Eon’s wrap-up here — Expression Upgrade, Grammar Drift, Decode."></textarea>
    <div class="acts"><button class="btn" data-read>Read it <span>→</span></button></div>
    <div class="out"></div></div>`);
  const { sheet, close } = openSheet(wrap);
  const ta = wrap.querySelector('textarea');
  setTimeout(() => ta.focus(), 300);
  wrap.querySelector('[data-read]').onclick = () => {
    const r = parseSummary(ta.value);
    const out = wrap.querySelector('.out');
    if (!r.spells.length) { out.innerHTML = '<p class="muted">I couldn’t find any spells in that. Check that it has the three headings.</p>'; return; }
    const counts = { trans: 0, curse: 0, incant: 0 }; r.spells.forEach(s => counts[s.type]++);
    out.innerHTML = `
      <label>Day</label><input type="number" inputmode="numeric" data-f="day" value="${r.day ?? ''}">
      <label>Date</label><input type="date" data-f="date" value="${r.date}">
      <label>Spoken with</label><input type="text" data-f="partner" value="${esc(r.partner)}">
      <div class="prev">${r.spells.map(s => `<div class="it"><span class="k">${KIND[s.type].name.toUpperCase().slice(0, 9)}</span><span>${esc(s.front.split('\n')[0])}</span></div>`).join('')}</div>
      <p class="muted" style="font-size:13px">${counts.trans} transfigurations · ${counts.curse} counter-curses · ${counts.incant} incantations</p>
      <div class="acts"><button class="btn wide" data-save><span>Print it</span><span>${r.spells.length} →</span></button></div>`;
    out.querySelector('[data-save]').onclick = async () => {
      const day = parseInt(out.querySelector('[data-f=day]').value) || null;
      const date = out.querySelector('[data-f=date]').value || localDate();
      const partner = out.querySelector('[data-f=partner]').value.trim();
      const id = 'en-' + date;
      const existing = S.issues.find(i => i.id === id);
      const save = async () => { await saveIssue({ id, day, date, partner }, r.spells); close(); location.hash = '#/issue/' + id; toast(`${dayLabel({ day, date })} is printed`); };
      if (existing) confirmSheet(`${dayLabel(existing)} is already printed. Print it again?`, 'Reprint', save); else save();
    };
  };
}

async function saveIssue(meta, parsed) {
  const now = Date.now();
  const old = S.spells.filter(s => s.issueId === meta.id);
  const keep = new Map(old.map(s => [s.type + '|' + s.front.toLowerCase(), s]));
  const spells = parsed.map((p, i) => {
    const prev = keep.get(p.type + '|' + p.front.toLowerCase());
    return { ...p, id: prev ? prev.id : db.uid('s'), issueId: meta.id, order: i, createdAt: prev ? prev.createdAt : now, updatedAt: now, seen: prev ? prev.seen : 0, lastSeen: prev ? prev.lastSeen : 0, star: prev ? prev.star : false, known: prev ? prev.known : false };
  });
  const iss = { ...meta, kind: 'english', createdAt: (S.issues.find(i => i.id === meta.id) || {}).createdAt || now, updatedAt: now };
  await db.delMany('spells', old.map(s => s.id).filter(id => !spells.some(s => s.id === id)));
  await db.put('issues', iss);
  await db.putMany('spells', spells);
  await load(); pickToday(true);
}

function editSheet(sp, after) {
  const f = (k, label, rows = 2) => `<label>${label}</label><textarea data-k="${k}" style="min-height:${rows * 26 + 20}px">${esc(sp[k] || '')}</textarea>`;
  let fields = '';
  if (sp.type === 'trans') fields = f('front', 'Upgraded') + f('key', 'Key phrase', 1) + f('note', 'Note') + f('said', 'You said');
  if (sp.type === 'curse') fields = f('front', 'Counter-curse · one per line', 3) + f('rule', 'Rule', 1) + f('note', 'Explanation', 4) + f('said', 'The curse (what slipped out)');
  if (sp.type === 'incant') fields = f('front', 'Incantation', 1) + f('meaning', 'Meaning', 2);
  const wrap = h(`<div><h3>Edit this spell</h3>${fields}<div class="acts"><button class="btn" data-s>Save</button><button class="chip" data-d>Delete spell</button></div></div>`);
  const { close } = openSheet(wrap);
  wrap.querySelector('[data-s]').onclick = async () => {
    wrap.querySelectorAll('[data-k]').forEach(t => { sp[t.dataset.k] = t.value.trim(); });
    sp.updatedAt = Date.now(); await db.put('spells', sp); await load(); close(); after && after();
  };
  wrap.querySelector('[data-d]').onclick = () => { close(); confirmSheet('Delete this spell?', 'Delete', async () => { await db.del('spells', sp.id); await load(); after && after(true); }); };
}

/* ---------- backup ---------- */
async function doBackup() {
  const data = await db.backup();
  const name = `Zine backup ${localDate()}.json`;
  const file = new File([JSON.stringify(data)], name, { type: 'application/json' });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title: name }); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
function doRestore() {
  const inp = h('<input type="file" accept="application/json,.json" hidden>'); document.body.appendChild(inp);
  inp.onchange = async () => {
    try { const json = JSON.parse(await inp.files[0].text()); const n = await db.restore(json); await load(); pickToday(true); render(); toast(`Restored · ${n} pieces merged`); }
    catch (e) { toast('That file isn’t a Zine backup'); }
    inp.remove();
  };
  inp.click();
}

/* ---------- views ---------- */
function topBar(left) {
  return `<div class="top">${left || `<a class="logo" href="#/"><img src="img/hat.webp" alt="">Zine</a>`}<button class="menu-btn" data-menu>MENU <i></i></button></div>`;
}

function printInner(sp) {
  if (!sp) return `<div class="label">NOTHING PRINTED YET</div>
    <div class="phrase">${inked('first spell', PAIRS[1][0], PAIRS[1][1])}</div>
    <div class="meaning">Paste today’s notes from Eon and they’ll be printed here.</div>
    <div class="row" style="justify-content:center"><button class="btn" data-paste>Paste today’s notes <span>→</span></button></div>`;
  const [a, b] = pairOf(sp); const iss = issueOf(sp);
  let main = '', sub = '';
  if (sp.type === 'trans') {
    main = sp.key ? inked(sp.key, a, b) : `<span style="font-family:var(--display);font-weight:600;font-size:.56em;letter-spacing:-.03em;line-height:1.1;display:block">${esc(sp.front)}</span>`;
    sub = sp.key ? `<div class="sentence">${esc(sp.front)}</div>` : '';
    if (sp.note) sub += `<div class="meaning">${esc(sp.note)}</div>`;
  } else if (sp.type === 'curse') {
    main = inked(sp.front.split('\n')[0], '#1F1D26', a);
    sub = `<div class="meaning">${esc(sp.rule || '')}</div>`;
  } else {
    main = inked(sp.front, a, b);
    sub = `<div class="meaning">${esc(sp.meaning || '')}</div>`;
  }
  return `<div class="label">${KIND[sp.type].name.toUpperCase()} · ${esc(dayLabel(iss)).toUpperCase()}</div>
    <div class="phrase">${main}</div>${sub}
    <div class="row"><button class="round" data-speak aria-label="Hear it">${ICON.speak}</button><a class="link" href="#/flip?all=1&from=${sp.id}">Flip all ${S.spells.length} →</a></div>`;
}

function viewHome() {
  const cnt = S.spells.length, iss = S.issues.length, g = S.gazette.length;
  const el = h(`<div class="view">
    ${topBar()}
    <h1 class="giant">Zine<span class="dash"></span></h1>
    <div class="by"><span class="g">by </span><span class="z">Zoi</span></div>
    <div class="stage">
      <div style="width:78%;margin:0 auto;aspect-ratio:360/212"><img src="img/zoi-head.webp" alt="Witch Zoi peeking over today’s spell" style="width:100%"></div>
      <div class="print tissue" style="margin-top:-3.6%" data-print><span class="tape l"></span><span class="tape r"></span>${printInner(today)}</div>
      <img class="hands" src="img/zoi-hands.webp" alt="" style="top:0">
    </div>
    <div style="margin-top:70px" class="sec"><span>On the rack</span><span>(03)</span></div>
    <div class="rack">
      <a href="#/english" style="left:0;top:26px">
        <div class="trio"><img src="img/zip.webp" alt=""><img src="img/cat.webp" alt="" style="height:66px"><img src="img/mandrake.webp" alt="" style="height:86px"></div>
        <div class="name">English<sup class="n">01</sup></div>
        <div class="meta">${iss} issue${iss === 1 ? '' : 's'} · ${cnt} spell${cnt === 1 ? '' : 's'}</div>
      </a>
      <a href="#/gazette" style="right:0;top:176px;text-align:right">
        <img src="img/noa.webp" alt="" style="width:150px;margin-left:auto">
        <div class="name">Gazette<sup class="n">02</sup></div>
        <div class="meta">${g ? `${g} issue${g === 1 ? '' : 's'} · latest ${fmtShort(S.gazette[0].date)}` : 'Waiting for Noa'}</div>
      </a>
      <div class="slot" style="left:8%;top:330px;color:var(--faint)">
        <img src="img/moon.webp" alt="" style="width:58px;opacity:.45">
        <div class="name" style="font-size:24px">Alchemy<sup class="n">03</sup></div>
        <div class="meta" style="color:var(--faint)">Not printed yet</div>
      </div>
    </div>
    <div class="foot"><span>Kept offline, on this device.</span><button class="chip" data-paste>Paste today</button></div>
    <div class="ver">ZINE ${VERSION}</div>
  </div>`);
  el.querySelectorAll('[data-paste]').forEach(b => b.onclick = e => { e.stopPropagation(); pasteSheet(); });
  const sp = el.querySelector('[data-speak]'); if (sp) sp.onclick = e => { e.stopPropagation(); speak(speakText(today)); };
  el.querySelector('[data-print]').onclick = e => { if (today && !e.target.closest('a,button')) location.hash = `#/flip?all=1&from=${today.id}`; };
  return el;
}

function viewEnglish() {
  const c = { trans: 0, curse: 0, incant: 0 }; S.spells.forEach(s => c[s.type]++);
  const partners = [...new Set(S.issues.map(i => i.partner).filter(Boolean))];
  const el = h(`<div class="view">
    ${topBar(`<a class="back" href="#/">← Rack</a>`)}
    <h1 class="title">English<sup>01</sup></h1>
    <div class="kicker" style="margin-top:12px">${S.spells.length} spell${S.spells.length === 1 ? '' : 's'} · ${S.issues.length} issue${S.issues.length === 1 ? '' : 's'}${partners.length ? ' · with ' + esc(partners.join(', ')) : ''}</div>
    ${S.spells.length ? `<a class="btn wide" style="margin-top:22px" href="#/flip?all=1"><span>Flip all</span><span>${S.spells.length} →</span></a>` : ''}
    ${Object.keys(KIND).map(k => `<div class="secrow"><img src="img/${KIND[k].emb}.webp" alt=""><span class="t">${KIND[k].name}</span><span class="c">${c[k]}</span></div>`).join('')}
    <div class="sec" style="margin-top:44px"><span>Issues</span><span>(${pad2(S.issues.length)})</span></div>
    ${S.issues.map(i => { const n = S.spells.filter(s => s.issueId === i.id).length; return `<a class="rowlink" href="#/issue/${i.id}"><span>${esc(dayLabel(i))}</span><span class="r">${esc(fmtShort(i.date))} · ${n}</span></a>`; }).join('') || `<div class="empty">No issues yet.<div style="margin-top:14px"><button class="chip" data-paste>Paste today’s notes</button></div></div>`}
  </div>`);
  el.querySelectorAll('[data-paste]').forEach(b => b.onclick = pasteSheet);
  return el;
}

function viewIssue(id) {
  const iss = S.issues.find(i => i.id === id);
  if (!iss) { location.hash = '#/english'; return h('<div></div>'); }
  const sps = S.spells.filter(s => s.issueId === id).sort((a, b) => ORDER[a.type] - ORDER[b.type] || a.order - b.order);
  let html = '';
  for (const k of Object.keys(KIND)) {
    const list = sps.filter(s => s.type === k); if (!list.length) continue;
    html += `<div class="secrow"><img src="img/${KIND[k].emb}.webp" alt=""><span class="t">${KIND[k].name}</span><span class="c">${list.length}</span></div>`;
    html += list.map(s => `<a class="rowlink" href="#/flip?issue=${id}&i=${sps.indexOf(s)}" style="font-size:17px"><span class="clamp">${esc(k === 'trans' && s.key ? s.key : s.front.split('\n')[0])}</span><span class="r">${s.star ? '<span class="star-mark">★</span>' : ''}${s.known ? ' known' : ''}</span></a>`).join('');
  }
  const el = h(`<div class="view">
    ${topBar(`<a class="back" href="#/english">← English<sup class="n" style="font-size:10px">01</sup></a>`)}
    <div style="display:flex;justify-content:space-between;align-items:flex-end"><h1 class="title">${esc(dayLabel(iss))}</h1><button class="chip" data-more aria-label="More">•••</button></div>
    <div class="kicker" style="margin-top:12px">${esc(fmtLong(iss.date))}${iss.partner ? ' · with ' + esc(iss.partner) : ''}</div>
    ${html}
    <a class="btn wide" style="margin-top:30px" href="#/flip?issue=${id}&i=0"><span>Flip this issue</span><span>${sps.length} →</span></a>
  </div>`);
  el.querySelector('[data-more]').onclick = () => {
    const { sheet, close } = openSheet(`<div class="menu"><button data-del>Delete this issue <span>×</span></button></div>`);
    sheet.querySelector('[data-del]').onclick = () => { close(); confirmSheet(`Delete ${dayLabel(iss)} and its ${sps.length} spells?`, 'Delete', async () => { await db.delMany('spells', sps.map(s => s.id)); await db.del('issues', id); await load(); pickToday(); location.hash = '#/english'; }); };
  };
  return el;
}

/* ---------- flip ---------- */
function cardHTML(sp) {
  const [a, b] = pairOf(sp); const iss = issueOf(sp);
  const r = rnd(hash(sp.id)); const tilt = ((r() - .5) * 2.2).toFixed(2);
  const day = esc(dayLabel(iss)).toUpperCase();
  if (sp.type === 'trans') {
    let sentence = esc(sp.front);
    if (sp.key) { const i = sp.front.toLowerCase().indexOf(sp.key.toLowerCase()); if (i >= 0) sentence = esc(sp.front.slice(0, i)) + inked(sp.front.slice(i, i + sp.key.length), a, b) + esc(sp.front.slice(i + sp.key.length)); }
    return `<div class="card tissue" style="transform:rotate(${tilt}deg)"><span class="tape l"></span><span class="tape r"></span>
      <div class="lab"><span style="color:${a}">TRANSFIGURATION</span><span class="muted">${day}</span></div>
      <div class="big inkwrap">${sentence}</div>
      ${sp.note ? `<div class="note">${esc(sp.note)}</div>` : ''}
      <img class="emb" src="img/zip.webp" alt="">
      ${sp.said ? `<div class="said"><b>YOU SAID</b><s>${esc(sp.said)}</s></div>` : ''}
    </div>`;
  }
  if (sp.type === 'curse') {
    const lines = sp.front.split('\n').filter(Boolean);
    return `<div class="card curse" style="transform:rotate(${tilt}deg)">
      <div class="field grain" style="--fa:${FIELDS[hash(sp.id + 'f') % FIELDS.length]}"></div><div class="corner grain"></div>
      <img class="cat" src="img/cat.webp" alt="">
      <div class="inner">
        <div class="lab"><span>COUNTER-CURSE</span><span style="opacity:.7">${day}</span></div>
        <div class="rights inkwrap${lines.length > 2 || lines.some(l => l.length > 18) ? ' many' : ''}">${lines.map(l => `<div>${inked(l, '#1F1D26', a)}</div>`).join('')}</div>
        ${sp.rule ? `<div class="rule">${esc(sp.rule)}</div>` : ''}
        ${sp.note ? `<div class="expl" data-expl>${esc(sp.note)}</div>` : ''}
      </div>
      ${sp.said ? `<div class="wrong"><b>THE CURSE</b>${esc(sp.said)}</div>` : ''}
    </div>`;
  }
  const seeds = Array.from({ length: 14 }, (_, i) => {
    const side = i % 3; const rot = Math.round(r() * 180);
    const pos = side === 0 ? `left:${30 + r() * 62}%;bottom:${3 + r() * 5}%` : side === 1 ? `top:${14 + r() * 60}%;left:${3 + r() * 4}%` : `top:${14 + r() * 66}%;right:${3 + r() * 4}%`;
    return `<i class="grain" style="${pos};transform:rotate(${rot}deg)"></i>`;
  }).join('');
  return `<div class="card tissue incant" style="transform:rotate(${tilt}deg);--ia:${a}"><span class="tape l"></span><span class="tape r"></span>
    <div class="seeds">${seeds}</div>
    <div class="lab"><span style="color:${a}">INCANTATION</span><span class="muted">${iss && iss.partner ? esc(iss.partner).toUpperCase() + ' · ' : ''}${day}</span></div>
    <div class="phrase inkwrap">${inked(sp.front, a, b)}</div>
    <div class="mean">${esc(sp.meaning || '')}</div>
    <div style="margin-top:auto;display:flex;align-items:flex-end;justify-content:space-between"><img src="img/mandrake.webp" alt="" style="width:58px"><span class="faint" style="font-size:12px">${iss && iss.partner ? esc(iss.partner) + ' said it' : ''}</span></div>
  </div>`;
}

function viewFlip(params) {
  let deck = [], idx = 0, mode = 'all';
  if (params.get('issue')) {
    mode = 'issue';
    deck = S.spells.filter(s => s.issueId === params.get('issue')).sort((a, b) => ORDER[a.type] - ORDER[b.type] || a.order - b.order);
    idx = Math.min(+params.get('i') || 0, deck.length - 1);
  } else {
    const first = S.spells.find(s => s.id === params.get('from'));
    deck = first ? [first, ...draw(29, new Set([first.id]))] : draw(30);
  }
  if (!deck.length) { location.hash = '#/'; return h('<div></div>'); }
  const el = h(`<div class="flip">
    <div class="bar"><button class="back" data-close aria-label="Close" style="width:44px">${ICON.x}</button><span class="kicker" data-count></span></div>
    <div class="deck" data-deck></div>
    <div class="tools">
      <button class="round" data-star aria-label="Star">${ICON.star}</button>
      <button class="round" data-speak aria-label="Hear it">${ICON.speak}</button>
      <span class="sp"></span>
      <button class="chip" data-known>Know it</button>
      <button class="chip" data-edit aria-label="Edit">•••</button>
    </div>
    <div class="hint">Swipe for the next one · tap to hear it</div>
  </div>`);
  const deckEl = el.querySelector('[data-deck]');
  const cur = () => deck[idx];
  function paint(dir = 0) {
    const sp = cur();
    const node = h(cardHTML(sp));
    const base = node.style.transform;
    if (dir) { node.style.opacity = '0'; node.style.transform = `${base} translateX(${dir * 40}px)`; }
    deckEl.innerHTML = ''; deckEl.appendChild(node);
    if (dir) requestAnimationFrame(() => requestAnimationFrame(() => { node.style.opacity = '1'; node.style.transform = base; }));
    el.querySelector('[data-count]').textContent = mode === 'issue' ? `${dayLabel(issueOf(sp)).toUpperCase()} · ${pad2(idx + 1)} / ${pad2(deck.length)}` : `ENGLISH · ${pad2(idx + 1)}`;
    el.querySelector('[data-star]').classList.toggle('on', !!sp.star);
    el.querySelector('[data-known]').classList.toggle('on', !!sp.known);
    const ex = node.querySelector('[data-expl]'); if (ex) ex.onclick = e => { e.stopPropagation(); ex.classList.toggle('open'); };
    markSeen(sp);
  }
  function go(d) {
    const n = idx + d;
    if (n < 0) return bounce();
    if (n >= deck.length) {
      if (mode === 'all') { deck.push(...draw(20, new Set(deck.slice(-15).map(s => s.id)))); }
      else return bounce();
    }
    idx = Math.min(n, deck.length - 1); paint(d);
  }
  function bounce() { const c = deckEl.firstElementChild; if (!c) return; const b = c.style.transform; c.style.transform = b + ' translateX(0)'; }
  // gestures
  let sx = 0, sy = 0, dx = 0, drag = false, moved = false;
  deckEl.addEventListener('pointerdown', e => { sx = e.clientX; sy = e.clientY; dx = 0; drag = true; moved = false; const c = deckEl.firstElementChild; if (c) { c.style.transition = 'none'; c._base = c._base || c.style.transform; } });
  deckEl.addEventListener('pointermove', e => {
    if (!drag) return; dx = e.clientX - sx; const dy = e.clientY - sy;
    if (Math.abs(dx) > 6 || Math.abs(dy) > 6) moved = true;
    const c = deckEl.firstElementChild; if (c && Math.abs(dx) > Math.abs(dy)) c.style.transform = `${c._base} translateX(${dx}px) rotate(${dx / 30}deg)`;
  });
  const end = e => {
    if (!drag) return; drag = false; const c = deckEl.firstElementChild;
    if (c) { c.style.transition = ''; }
    if (!moved) { if (!e.target.closest('[data-expl]')) speak(speakText(cur())); if (c) c.style.transform = c._base; return; }
    if (Math.abs(dx) > 70) { if (c) { c.style.transform = `${c._base} translateX(${dx < 0 ? -500 : 500}px) rotate(${dx < 0 ? -12 : 12}deg)`; c.style.opacity = '0'; } setTimeout(() => go(dx < 0 ? 1 : -1), 180); }
    else if (c) c.style.transform = c._base;
  };
  deckEl.addEventListener('pointerup', end); deckEl.addEventListener('pointercancel', end);
  el.querySelector('[data-close]').onclick = () => { if (history.length > 1) history.back(); else location.hash = '#/'; };
  el.querySelector('[data-speak]').onclick = () => speak(speakText(cur()));
  el.querySelector('[data-star]').onclick = async () => { const s = cur(); s.star = !s.star; s.updatedAt = Date.now(); await db.put('spells', s); el.querySelector('[data-star]').classList.toggle('on', s.star); toast(s.star ? 'Extra tape — you’ll see it more' : 'Tape off'); };
  el.querySelector('[data-known]').onclick = async () => { const s = cur(); s.known = !s.known; s.updatedAt = Date.now(); await db.put('spells', s); el.querySelector('[data-known]').classList.toggle('on', s.known); toast(s.known ? 'Into the grimoire — it’ll show up rarely' : 'Back on the wall'); };
  el.querySelector('[data-edit]').onclick = () => editSheet(cur(), deleted => {
    if (deleted) { deck.splice(idx, 1); if (!deck.length) { location.hash = '#/'; return; } idx = Math.min(idx, deck.length - 1); }
    else deck[idx] = S.spells.find(s => s.id === deck[idx].id) || deck[idx];
    paint();
  });
  flipState = { key: e => { if (e.key === 'ArrowRight') go(1); if (e.key === 'ArrowLeft') go(-1); } };
  setTimeout(() => paint(), 0);
  return el;
}

/* ---------- gazette ---------- */
function pickGazette() {
  const inp = h('<input type="file" accept="image/*" multiple hidden>'); document.body.appendChild(inp);
  inp.onchange = async () => {
    const files = [...inp.files]; let last = null;
    for (const f of files) {
      const bmp = await createImageBitmap(f).catch(() => null);
      const date = localDate(new Date(f.lastModified || Date.now()));
      const g = { id: db.uid('g'), date, blob: f, w: bmp ? bmp.width : 0, h: bmp ? bmp.height : 0, createdAt: Date.now() };
      await db.put('gazette', g); last = g;
    }
    inp.remove(); await load();
    if (last) { toast(files.length > 1 ? `${files.length} issues delivered` : 'Delivered by Noa'); location.hash = '#/gazette/' + last.id; render(); }
  };
  inp.click();
}
const urls = new Map();
const blobUrl = g => { if (!urls.has(g.id)) urls.set(g.id, URL.createObjectURL(g.blob)); return urls.get(g.id); };

function viewGazette(id) {
  const g = S.gazette.find(x => x.id === id) || S.gazette[0];
  const el = h(`<div class="view">
    ${topBar(`<a class="back" href="#/">← Rack</a>`)}
    <div style="display:flex;justify-content:space-between;align-items:flex-end;gap:10px">
      <h1 class="title" style="font-size:clamp(60px,19vw,120px)">Gazette<sup>02</sup></h1>
      <img src="img/noa.webp" alt="Noa the dove" style="width:96px;margin-bottom:-4px">
    </div>
    <div style="display:flex;justify-content:space-between;align-items:center;margin-top:14px">
      <span class="kicker" style="color:var(--blue)">${g ? esc(fmtLong(g.date)) : 'No issues yet'}</span>
      <span style="display:flex;gap:8px">${g ? '<button class="chip" data-more aria-label="More">•••</button>' : ''}<button class="chip" data-add>Add an issue</button></span>
    </div>
    <div data-reader></div>
    ${S.gazette.length > 1 ? `<div class="sec" style="margin-top:36px"><span>Back issues</span><span>(${pad2(S.gazette.length)})</span></div>
    <div class="backs">${S.gazette.map(x => `<button data-g="${x.id}"><div class="th${g && x.id === g.id ? ' cur' : ''}" style="background-image:url(${blobUrl(x)})"></div><span>${esc(fmtShort(x.date))}</span></button>`).join('')}</div>` : ''}
  </div>`);
  el.querySelector('[data-add]').onclick = pickGazette;
  el.querySelectorAll('[data-g]').forEach(b => b.onclick = () => { location.hash = '#/gazette/' + b.dataset.g; });
  const reader = el.querySelector('[data-reader]');
  if (!g) { reader.innerHTML = `<div class="empty">Save the magazine page from Gemini to Photos,<br>then add it here. Noa will file it.</div>`; return el; }
  const spread = g.w > g.h * 1.15;
  let page = 0; const pages = spread ? 2 : 1;
  reader.innerHTML = `<div class="reader"><div class="pagebox" style="aspect-ratio:${spread ? g.w / 2 : g.w} / ${g.h}"><img src="${blobUrl(g)}" alt="Gazette page" style="${spread ? 'width:200%;left:0' : 'width:100%;left:0'}"></div>
    <div class="pager"><span class="dots">${pages > 1 ? '<i class="on"></i><i></i>' : ''}<span style="margin-left:6px" data-pn>${pages > 1 ? '1 / 2' : ''}</span></span><span>Tap for the spread</span></div></div>`;
  const box = reader.querySelector('.pagebox'), img = box.querySelector('img');
  const setPage = p => { page = Math.max(0, Math.min(pages - 1, p)); img.style.left = `-${page * 100}%`; reader.querySelectorAll('.dots i').forEach((d, i) => d.classList.toggle('on', i === page)); const pn = reader.querySelector('[data-pn]'); if (pages > 1) pn.textContent = `${page + 1} / 2`; };
  let sx = 0, mv = false;
  box.addEventListener('pointerdown', e => { sx = e.clientX; mv = false; });
  box.addEventListener('pointermove', e => { if (Math.abs(e.clientX - sx) > 8) mv = true; });
  box.addEventListener('pointerup', e => {
    const dx = e.clientX - sx;
    if (mv && Math.abs(dx) > 40) setPage(page + (dx < 0 ? 1 : -1));
    else if (!mv) openSpread(g);
  });
  el.querySelector('[data-more]').onclick = () => {
    const { sheet, close } = openSheet(`<h3>This issue</h3><label>Date</label><input type="date" data-d value="${g.date}"><div class="acts"><button class="btn" data-s>Save</button><button class="chip" data-del>Delete issue</button></div>`);
    sheet.querySelector('[data-s]').onclick = async () => { g.date = sheet.querySelector('[data-d]').value || g.date; await db.put('gazette', g); await load(); close(); render(); };
    sheet.querySelector('[data-del]').onclick = () => { close(); confirmSheet('Delete this Gazette issue?', 'Delete', async () => { await db.del('gazette', g.id); await load(); location.hash = '#/gazette'; render(); }); };
  };
  return el;
}
function openSpread(g) {
  const ov = h(`<div class="spread"><button class="x" aria-label="Close">${ICON.x}</button><img src="${blobUrl(g)}" alt="Gazette spread"></div>`);
  document.body.appendChild(ov);
  ov.querySelector('.x').onclick = () => ov.remove();
  let lastTap = 0;
  ov.querySelector('img').onclick = () => { const n = Date.now(); if (n - lastTap < 320) ov.classList.toggle('zoom'); lastTap = n; };
}

/* ---------- router ---------- */
function render() {
  flipState = null;
  const raw = location.hash.slice(1) || '/';
  const [path, qs] = raw.split('?');
  const params = new URLSearchParams(qs || '');
  const parts = path.split('/').filter(Boolean);
  let v;
  if (!parts.length) v = viewHome();
  else if (parts[0] === 'english') v = viewEnglish();
  else if (parts[0] === 'issue') v = viewIssue(parts[1]);
  else if (parts[0] === 'flip') v = viewFlip(params);
  else if (parts[0] === 'gazette') v = viewGazette(parts[1]);
  else v = viewHome();
  $app.innerHTML = ''; $app.appendChild(v);
  const mb = v.querySelector('[data-menu]'); if (mb) mb.onclick = menuSheet;
  if (parts[0] !== 'flip') window.scrollTo(0, 0);
}
document.addEventListener('keydown', e => flipState && flipState.key(e));
window.addEventListener('hashchange', render);

let hiddenAt = 0;
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { hiddenAt = Date.now(); return; }
  if (hiddenAt && Date.now() - hiddenAt > 10 * 60e3 && !(location.hash.slice(1) || '/').startsWith('/flip')) { pickToday(true); if ((location.hash || '#/') === '#/') render(); }
  checkUpdate();
});

/* ---------- service worker ---------- */
let swReg = null;
function checkUpdate() { if (swReg) swReg.update().catch(() => {}); }
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('sw.js').then(r => { swReg = r; }).catch(() => {});
  let reloaded = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (reloaded || document.querySelector('.sheet.show,.spread')) return;
    reloaded = true; location.reload();
  });
}

(async function start() {
  try { if (navigator.storage && navigator.storage.persist) await navigator.storage.persist(); } catch (e) {}
  await load(); pickToday(true); render();
})();
