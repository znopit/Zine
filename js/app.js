import * as db from './db.js';
import { parseSummary } from './parse.js';
import { LAYERS } from './layers.js';
import { readLesson, readLessons, runnable } from './lesson.js';

export const VERSION = 'v5.6';
const ART_V = '47';   // bump together with the ?a= in app.css whenever the art changes
export const BUILT = '2027-01-01';

const KIND = {
  trans: { name: 'Transfiguration', emb: 'zip-cape' },
  curse: { name: 'Counter-curse', emb: 'shoe' },
  incant: { name: 'Incantations', emb: 'mandrake2' },
};
const ORDER = { trans: 0, curse: 1, incant: 2 };
const ICON = {
  speak: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 7.5h3l4-3.5v12l-4-3.5H3z" style="fill:var(--B)"/><path d="M13 7a4 4 0 0 1 0 6M15.5 4.5a7.5 7.5 0 0 1 0 11" fill="none" style="stroke:var(--B)" stroke-width="1.8" stroke-linecap="round"/></svg>',
  star: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 2.5l2.3 4.8 5.2.7-3.8 3.6.9 5.2L10 14.3l-4.6 2.5.9-5.2L2.5 8l5.2-.7z" fill="none" style="stroke:var(--B)" stroke-width="1.8" stroke-linejoin="round"/></svg>',
  broom: '<svg viewBox="0 0 40 44" aria-hidden="true"><path d="M8,4 L30,28 L27,31 L5,7 Z" style="fill:var(--O)"/><path d="M26,26 C18,32 16,40 20,44 C30,44 38,38 40,32 C38,28 34,26 30,24 Z" style="fill:var(--Y)"/><path d="M27,33 l3,8 M32,31 l5,7" style="stroke:var(--O)" stroke-width="1.4" stroke-linecap="round"/></svg>',
};

const $app = document.getElementById('app');
let S = { issues: [], spells: [], heart: [], all: [], lessons: [], muse: [] };   // spells = in play · heart = known by heart, kept only so they never come back as new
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
const inIssue = (sp, id) => sp.issueId === id || (sp.alsoIn || []).includes(id);
/* ---------- repeats: the same phrase from two different days (or two different AIs) is one spell ---------- */
// "can't hold a candle to (someone)" = "can't hold a candle to someone"; case, punctuation and placeholders don't count
function sig(sp) {
  const t = sp.type === 'trans' && sp.key ? sp.key : (sp.front || '').split('\n')[0];
  return t.toLowerCase().replace(/[’‘]/g, "'").replace(/\([^)]*\)/g, ' ').replace(/\b(someone'?s?|something|somebody|sb|sth|one's)\b/g, ' ')
    .replace(/[^a-z0-9' ]+/g, ' ').replace(/'/g, '').replace(/\s+/g, ' ').trim();
}
// fold b into a (a is the older one and stays)
function fold(a, b) {
  a.alsoIn = [...new Set([...(a.alsoIn || []), ...(b.issueId !== a.issueId ? [b.issueId] : []), ...(b.alsoIn || [])])].filter(x => x !== a.issueId);
  a.star = a.star || b.star;
  a.seen = (a.seen || 0) + (b.seen || 0);
  a.lastSeen = Math.max(a.lastSeen || 0, b.lastSeen || 0);
  a.known = a.known && b.known;
  a.done = !!(a.done && b.done);
  for (const k of ['note', 'meaning', 'rule', 'said', 'key']) if (!a[k] && b[k]) a[k] = b[k];
  a.updatedAt = Date.now();
  return a;
}
// tidy repeats already saved (runs on every open; writes only when it finds some)
async function mergeRepeats() {
  const by = new Map(), drop = [], changed = new Set();
  for (const sp of [...S.all].sort((x, y) => (x.createdAt || 0) - (y.createdAt || 0))) {
    const k = sig(sp); if (!k) continue;
    const first = by.get(k);
    if (!first) { by.set(k, sp); continue; }
    fold(first, sp); changed.add(first); drop.push(sp.id);
  }
  if (!drop.length) return 0;
  await db.putMany('spells', [...changed]); await db.delMany('spells', drop); await load();
  return drop.length;
}
const dayLabel = iss => iss && iss.day ? `Day ${pad2(iss.day)}` : (iss ? fmtShort(iss.date) : '');


/* ---------- colour modes: night print (blue/aqua/orange) and witch hour (Mattotti: ultramarine, orange, cadmium red) ---------- */
const MODE_KEY = 'zine-mode';
let modePref = (() => { try { return localStorage.getItem(MODE_KEY) || 'auto'; } catch (e) { return 'auto'; } })();
let witch = false, late = false;
const hourNow = () => new Date().getHours();
function applyMode() {
  const hr = hourNow();
  witch = modePref === 'witch' || (modePref === 'auto' && hr < 6);   // from midnight until 6, the witch inks come out
  late = hr >= 23 || hr < 5;                                         // late night: warmer lamp, sparkles, Zoi yawns
  document.body.classList.toggle('witch', witch);
  document.body.classList.toggle('late', late);
  return `${witch}|${late}`;
}
applyMode();
const IMG = (n, w = witch) => `img/${w ? 'w/' : ''}${n}.webp?a=${ART_V}`;
const U = n => `calc(var(--u)*${+(+n).toFixed(2)})`;
// a line of type printed at x/y (y = baseline) on the art's 400-unit grid
function tx(x, y, size, cls, html, o = {}) {
  const tr = [];
  if (o.end) tr.push('translateX(-100%)');
  if (o.rot) tr.push(`rotate(${o.rot}deg)`);
  const st = `left:${U(x)};top:${U(y - size * .76)};font-size:${U(size)};` + (o.ls ? `letter-spacing:${U(o.ls)};` : '') + (o.w ? `font-weight:${o.w};` : '') +
    (tr.length ? `transform:${tr.join(' ')};transform-origin:${o.end ? '100%' : '0'} 76%;` : '') + (o.style || '');
  return `<span class="t ${cls}" style="${st}"${o.attr ? ' ' + o.attr : ''}>${html}</span>`;
}
const hot = (x, y, w, hh, attr) => `<a class="hot" style="left:${U(x)};top:${U(y)};width:${U(w)};height:${U(hh)}" ${attr}></a>`;
const ib2 = (t, cls = '') => `<span class="ib2 ${cls}" data-t="${esc(t)}">${esc(t)}</span>`;
const kb = (t, cls = '', st = '') => `<span class="kb ${cls}" data-t="${esc(t)}" style="${st}">${esc(t)}</span>`;
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
function toast(msg, act, fn) {
  document.querySelectorAll('.toast').forEach(t => t.remove());
  const t = h(`<div class="toast${act ? ' up' : ''}">${esc(msg)}${act ? `<button>${esc(act)}</button>` : ''}</div>`); document.body.appendChild(t);
  if (act) t.querySelector('button').onclick = () => { t.remove(); fn(); };
  setTimeout(() => t.remove(), act ? 4500 : 2200);
}
const setHeart = async (sp, on) => { sp.done = on; sp.known = false; sp.updatedAt = Date.now(); await db.put('spells', sp); await load(); pickToday(); };
function speak(text) {
  try {
    const synth = window.speechSynthesis; if (!synth) return toast('No voice on this device');
    if (synth.speaking || synth.pending) synth.cancel();
    synth.resume && synth.resume();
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
  const [issues, spells, lessons, muse] = await Promise.all([db.all('issues'), db.all('spells'), db.all('lessons'), db.all('muse')]);
  muse.sort((a, b) => (b.no || 0) - (a.no || 0) || (b.date || '').localeCompare(a.date || ''));
  issues.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  spells.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  lessons.sort((a, b) => (b.date || '').localeCompare(a.date || '') || b.createdAt - a.createdAt);
  S = { issues, spells: spells.filter(s => !s.done), heart: spells.filter(s => s.done), all: spells, lessons, muse };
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
function draw(n, exclude = new Set(), kind = null) {
  const now = Date.now();
  const pool = S.spells.filter(s => !exclude.has(s.id) && (!kind || s.type === kind)).map(s => ({ s, w: weight(s, now) }));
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
    <button data-a="paste">Paste something new <span>→</span></button>
    <button data-a="backup">Backup <span>↓</span></button>
    <button data-a="restore">Restore <span>↑</span></button>
  </div>
  <div class="modes"><span>Colours</span><div>${[['auto', 'Auto'], ['night', 'Night print'], ['witch', 'Witch hour']].map(([k, t]) => `<button class="chip${modePref === k ? ' on' : ''}" data-mode="${k}">${t}</button>`).join('')}</div><small>Auto turns to witch hour at midnight.</small></div><div class="ver">ZINE ${VERSION} · ${BUILT} · KEPT OFFLINE, ON THIS DEVICE</div>`);
  sheet.querySelector('[data-a=paste]').onclick = () => { close(); setTimeout(pasteSheet, 300); };
  sheet.querySelector('[data-a=backup]').onclick = () => { close(); doBackup(); };
  sheet.querySelector('[data-a=restore]').onclick = () => { close(); doRestore(); };
  sheet.querySelectorAll('[data-mode]').forEach(b => b.onclick = () => { modePref = b.dataset.mode; try { localStorage.setItem(MODE_KEY, modePref); } catch (e) {} close(); applyMode(); warmArt(); render(); });
}

function pasteSheet() {
  const wrap = h(`<div><h3>Paste it here</h3>
    <textarea placeholder="Today’s English wrap-up, a card for the Coven, or a whole Hexwork lesson."></textarea>
    <div class="acts"><button class="btn" data-read>Read it <span>→</span></button></div>
    <div class="out"></div></div>`);
  const { sheet, close } = openSheet(wrap);
  const ta = wrap.querySelector('textarea');
  setTimeout(() => ta.focus(), 300);
  wrap.querySelector('[data-read]').onclick = () => {
    const found = readLessons(ta.value);
    if (found.length) return lessonFound(found, wrap, close);
    const cards = readMuse(ta.value);
    if (cards.length) return museFound(cards, wrap, close);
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
      const save = async () => { await saveIssue({ id, day, date, partner }, r.spells); close(); location.hash = '#/issue/' + id; toast(`${dayLabel({ day, date })} is printed` + (lastMerged ? ` · ${lastMerged} already in Zine, merged` : '')); };
      if (existing) confirmSheet(`${dayLabel(existing)} is already printed. Print it again?`, 'Reprint', save); else save();
    };
  };
}

/* ---------- Coven: Muse cards ---------- */
// a card arrives as JSON: {"type":"muse","no":1,"date":…,"theme":…,"move":…,"story":…,"how":…,"use":…,"artist":…,"from":…,"svg":"<svg…>"}
// every card belongs to a suit, like tarot: art (Zip's Muse), photo (Eon), kitchen, or anything new — no new page needed
const SUITS = {
  art: { name: 'Art', ink: 'var(--B)', icon: '<path d="M4 20 C6 14 10 12 13 13 L20 4 L21 5 L14 14 C15 17 12 21 4 20 Z" fill="currentColor"/>' },
  photo: { name: 'Photo', ink: 'var(--A)', icon: '<rect x="2" y="7" width="20" height="13" rx="2" fill="currentColor"/><rect x="8" y="4" width="8" height="4" fill="currentColor"/><circle cx="12" cy="13.5" r="4.2" fill="var(--paper)"/><circle cx="12" cy="13.5" r="2.2" fill="currentColor"/>' },
  kitchen: { name: 'Kitchen', ink: 'var(--O)', icon: '<ellipse cx="9" cy="8" rx="5" ry="6" fill="currentColor"/><path d="M11 13 L21 22 L19.5 23.5 L9.5 14.5 Z" fill="currentColor"/>' },
};
const suitOf = m => SUITS[m.suit] || { name: (m.suit || 'Other').replace(/^./, c => c.toUpperCase()), ink: 'var(--O)', icon: '<path d="M12 2l2.6 6.6 7 .6-5.4 4.6 1.7 6.9L12 17l-5.9 3.7 1.7-6.9L2.4 9.2l7-.6z" fill="currentColor"/>' };
const suitIcon = m => `<svg viewBox="0 0 24 24" class="si" style="color:${suitOf(m).ink}" aria-hidden="true">${suitOf(m).icon}</svg>`;
function readMuse(text) {
  const t = (text || '').replace(/```[a-z]*\n?/gi, '').trim();
  const tries = [t, `[${t.replace(/}\s*{/g, '},{')}]`];
  const i = t.indexOf('{'), j = t.lastIndexOf('}');
  if (i >= 0 && j > i) tries.push(t.slice(i, j + 1), `[${t.slice(i, j + 1).replace(/}\s*{/g, '},{')}]`);
  for (const x of tries) {
    try { const v = JSON.parse(x); const arr = (Array.isArray(v) ? v : [v]).filter(c => c && (c.type === 'muse' || c.type === 'card') && (c.move || c.artist)); if (arr.length) return arr; } catch (e) {}
  }
  return [];
}
function museFound(cards, wrap, close) {
  const out = wrap.querySelector('.out');
  out.innerHTML = `<p class="muted" style="font-size:13px;margin-top:14px">${cards.length > 1 ? cards.length + ' Muse cards' : 'A Muse card'} for the Coven</p>
    <div class="prev">${cards.map(c => `<div class="it"><span class="k">${esc(suitOf({ suit: c.suit || (c.type === 'muse' ? 'art' : '') }).name.toUpperCase())} ${pad2(c.no || 0)}</span><span>${esc(c.move || '')} · ${esc(c.artist || '')}</span></div>`).join('')}</div>
    <div class="acts"><button class="btn wide" data-save><span>Give it to the moon</span><span>→</span></button></div>`;
  out.querySelector('[data-save]').onclick = async () => {
    const now = Date.now(); let last = null;
    for (const c of cards) {
      const suit = String(c.suit || (c.type === 'muse' ? 'art' : 'other')).toLowerCase().trim();
      const id = 'm-' + (suit === 'art' ? '' : suit + '-') + (c.no ? pad2(c.no) : '') + '-' + (c.date || localDate());
      const cur = S.muse.find(m => m.id === id);
      const rec = { id, suit, no: +c.no || null, date: c.date || localDate(), theme: c.theme || '', move: c.move || '', story: c.story || '', how: c.how || '', use: c.use || '', artist: c.artist || '', from: c.from || '', svg: typeof c.svg === 'string' ? c.svg : '', pics: cur ? cur.pics || [] : [], createdAt: cur ? cur.createdAt : now, updatedAt: now };
      await db.put('muse', rec); last = rec;
    }
    await load(); close(); location.hash = '#/coven/' + last.id; toast('The moon is awake');
  };
}
// the card's little drawing is reprinted in this press's inks (riso blue / fluoro pink / yellow → the night or witch inks)
function museArt(m) {
  if (!m.svg || !/^\s*<svg[\s>]/i.test(m.svg)) return '';
  const ink = witch ? { b: '#3A2FA8', p: '#E3261F', y: '#FFE03A', paper: '#EEEBE3' } : { b: '#3B45B5', p: '#F0602C', y: '#FFCC3A', paper: '#EEEBE3' };
  let x = m.svg.replace(/#0078BF/gi, ink.b).replace(/#FF48B0/gi, ink.p).replace(/#FFE800/gi, ink.y).replace(/#F3EFE6/gi, ink.paper);
  if (!/xmlns=/.test(x)) x = x.replace(/<svg/i, "<svg xmlns='http://www.w3.org/2000/svg'");
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(x);   // shown as an image: nothing in it can run
}
const museFresh = () => S.muse.some(m => m.date === localDate() || Date.now() - (m.createdAt || 0) < 18 * 36e5);
function tarot(m, big = false) {
  const art = museArt(m);
  return `<span class="tarot${big ? ' big' : ''}" style="--suit:${suitOf(m).ink}"><span class="tt"><span>${suitIcon(m)}NO. ${pad2(m.no || 0)}</span><span>${esc((m.theme || suitOf(m).name).toUpperCase())}</span></span>
    <span class="tw">${art ? `<img src="${art}" alt="">` : `<svg viewBox="0 0 24 24" class="bigsuit" style="color:${suitOf(m).ink}" aria-hidden="true">${suitOf(m).icon}</svg>`}</span>
    <span class="tm">${esc(m.move)}</span><span class="ta">${esc(m.artist)}</span>${big && m.from ? `<span class="tf">${esc(m.from)}</span>` : ''}</span>`;
}

let covenSuit = 'all';
function viewCoven() {
  const suits = [...new Set(S.muse.map(m => m.suit || 'art'))];
  if (!suits.includes(covenSuit)) covenSuit = 'all';
  const shown = covenSuit === 'all' ? S.muse : S.muse.filter(m => (m.suit || 'art') === covenSuit);
  const artists = new Set(S.muse.map(m => m.artist).filter(Boolean)).size;
  const sub = S.muse.length ? `${plural(S.muse.length, 'card')} · ${plural(suits.length, 'suit')}${artists ? ' · ' + plural(artists, 'artist') : ''}`.toUpperCase() : 'THE MOON IS WAITING FOR A CARD';
  const el = h(`<div class="view"><div class="print">
    <img class="art" src="${IMG('cov-top')}" alt="The moon in a nightcap shines on a little table with three tarot cards">
    <div class="ov">
      ${tx(24, 166, 7.6, 'k', esc(sub), { ls: 1.3 })}
      ${hot(14, 18, 92, 36, 'href="#/" aria-label="Back to Zine"')}
      ${hot(338, 10, 56, 62, 'href="javascript:void 0" data-menu aria-label="Menu"')}
      ${hot(262, 90, 130, 110, S.muse.length ? `href="#/coven/${S.muse[Math.floor(Math.random() * S.muse.length)].id}" aria-label="Draw a card"` : 'href="javascript:void 0" data-paste')}
      ${hot(96, 214, 210, 110, S.muse.length ? `href="#/coven/${S.muse[Math.floor(Math.random() * S.muse.length)].id}" aria-label="Draw a card"` : 'href="javascript:void 0" data-paste')}
    </div></div>
    <div class="blue">
      ${S.muse.length ? `<div class="lbl" style="margin-top:0"><span>THE CARDS</span><span>TAP THE MOON TO DRAW ONE</span></div>
      ${suits.length > 1 ? `<div class="suits">${['all', ...suits].map(k => `<button class="${k === covenSuit ? 'on' : ''}" data-suit="${k}">${k === 'all' ? 'All' : esc(suitOf({ suit: k }).name)}</button>`).join('')}</div>` : ''}
      <div class="deckgrid">${shown.map(m => `<a href="#/coven/${m.id}">${tarot(m)}</a>`).join('')}<button class="newcard" data-paste><span>+</span>PASTE A NEW CARD</button></div>`
      : `<div class="empty">Paste the Muse card from Zip<br>with the same button as your notes.</div><button class="ticket next" data-paste style="width:100%">PASTE A MUSE CARD</button>`}
    </div>
    <div class="colophon">KEPT BY THE MOON · ZINE ${VERSION}</div>
  </div>`);
  el.querySelectorAll('[data-paste]').forEach(b => b.onclick = e => { e.preventDefault(); pasteSheet(); });
  el.querySelectorAll('[data-suit]').forEach(b => b.onclick = () => { covenSuit = b.dataset.suit; const y = scrollY; render(); setTimeout(() => scrollTo(0, y), 0); });
  return el;
}

function viewMuse(id) {
  const i = S.muse.findIndex(m => m.id === id), m = S.muse[i];
  if (!m) { location.hash = '#/coven'; return h('<div></div>'); }
  const prev = S.muse[i + 1], next = S.muse[i - 1];
  const el = h(`<div class="view"><div style="height:calc(100cqw / 40)"></div><div class="blue">
    <div class="topk"><a href="#/coven">← Coven</a><button data-menu class="broom" aria-label="Menu">${ICON.broom}</button></div>
    <div class="museone">${tarot(m, true)}</div>
    <div class="musetext">
      ${m.story ? `<b>THE STORY</b><p>${esc(m.story)}</p>` : ''}
      ${m.how ? `<b>HOW IT’S DONE</b><p>${esc(m.how)}</p>` : ''}
      ${m.use ? `<b>STEAL IT</b><p class="steal">${esc(m.use)}</p>` : ''}
    </div>
    <div class="lbl"><span>PICTURES</span><span>${pad2((m.pics || []).length)}</span></div>
    <div class="musepics">${(m.pics || []).map((b, k) => `<button data-pic="${k}"><img src="${URL.createObjectURL(b)}" alt=""></button>`).join('')}<button class="addpic" data-addpic>+ Add a screenshot</button></div>
    <div class="musenav">${prev ? `<a href="#/coven/${prev.id}">← No. ${pad2(prev.no || 0)}</a>` : '<span></span>'}<button data-more>•••</button>${next ? `<a href="#/coven/${next.id}">No. ${pad2(next.no || 0)} →</a>` : '<span></span>'}</div>
  </div><div class="colophon">KEPT BY THE MOON</div></div>`);
  el.querySelector('[data-addpic]').onclick = () => {
    const inp = h('<input type="file" accept="image/*" multiple hidden>'); document.body.appendChild(inp);
    inp.onchange = async () => { const files = [...inp.files]; inp.remove(); if (!files.length) return; m.pics = [...(m.pics || []), ...files]; m.updatedAt = Date.now(); await db.put('muse', m); await load(); render(); toast(files.length > 1 ? `${files.length} pictures added` : 'Picture added'); };
    inp.click();
  };
  el.querySelectorAll('[data-pic]').forEach(b => b.onclick = () => {
    const k = +b.dataset.pic; const url = URL.createObjectURL(m.pics[k]);
    const ov = h(`<div class="spread"><div class="sc"><img src="${url}" alt="" style="width:100vw"></div><button class="x" aria-label="Close">✕</button><button class="delpic" aria-label="Remove picture">Remove</button></div>`);
    document.body.appendChild(ov);
    ov.querySelector('.x').onclick = () => ov.remove();
    ov.querySelector('.delpic').onclick = () => confirmSheet('Remove this picture?', 'Remove', async () => { m.pics.splice(k, 1); m.updatedAt = Date.now(); await db.put('muse', m); ov.remove(); await load(); render(); });
  });
  el.querySelector('[data-more]').onclick = () => {
    const { sheet, close } = openSheet(`<div class="menu"><button data-del>Delete this card <span>×</span></button></div>`);
    sheet.querySelector('[data-del]').onclick = () => { close(); confirmSheet(`Delete “${m.move}”?`, 'Delete', async () => { await db.del('muse', m.id); await load(); location.hash = '#/coven'; }); };
  };
  return el;
}

async function saveIssue(meta, parsed) {
  const now = Date.now();
  const old = S.all.filter(s => s.issueId === meta.id);
  const keep = new Map(old.map(s => [s.type + '|' + s.front.toLowerCase(), s]));
  const elsewhere = new Map(S.all.filter(s => s.issueId !== meta.id).map(s => [sig(s), s]));
  const twins = new Map(), seenHere = new Set(), spells = [];
  parsed.forEach((p, i) => {
    const k = sig(p);
    if (k && seenHere.has(k)) return;              // the same phrase twice in one paste
    seenHere.add(k);
    const twin = k && elsewhere.get(k);
    if (twin) {                                    // met again: it joins the old spell, and comes back into the deck
      const heart = twin.done;
      fold(twin, { ...p, issueId: meta.id });
      twin.done = heart && p.type === 'incant';    // by heart stays by heart when someone else says it …
      if (p.type !== 'incant') twin.known = false; // … but the same slip twice means it isn't settled yet
      twins.set(twin.id, twin); return;
    }
    const prev = keep.get(p.type + '|' + p.front.toLowerCase());
    spells.push({ ...p, id: prev ? prev.id : db.uid('s'), issueId: meta.id, order: i, createdAt: prev ? prev.createdAt : now, updatedAt: now, seen: prev ? prev.seen : 0, lastSeen: prev ? prev.lastSeen : 0, star: prev ? prev.star : false, known: prev ? prev.known : false, done: prev ? !!prev.done : false, alsoIn: prev ? prev.alsoIn || [] : [] });
  });
  lastMerged = twins.size; run = null;
  const iss = { ...meta, kind: 'english', createdAt: (S.issues.find(i => i.id === meta.id) || {}).createdAt || now, updatedAt: now };
  await db.delMany('spells', old.map(s => s.id).filter(id => !spells.some(s => s.id === id)));
  await db.put('issues', iss);
  await db.putMany('spells', [...spells, ...twins.values()]);
  await load(); pickToday(true);
}
let lastMerged = 0;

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
    try { const json = JSON.parse(await inp.files[0].text()); const n = await db.restore(json); await load(); pickToday(true); render(); await mergeRepeats(); toast(`Restored · ${n} pieces merged`); }
    catch (e) { toast('That file isn’t a Zine backup'); }
    inp.remove();
  };
  inp.click();
}

/* ---------- views ---------- */
let playedHome = false; // today's spell is stamped once per time the app is opened

function spellParts(sp) {
  if (!sp) return { hd: 'TODAY’S SPELL', big: 'first spell', sub: 'Tap Zoi at the press to print today’s notes.' };
  const iss = issueOf(sp); const hd = `TODAY’S SPELL · ${dayLabel(iss).toUpperCase()}`;
  if (sp.type === 'trans') return { hd, big: sp.key || sp.front, sub: sp.key ? sp.front : '' };
  if (sp.type === 'curse') { const ls = sp.front.split('\n').filter(Boolean); return { hd, big: ls[0] || '', sub: ls.slice(1).join(' · ') || (sp.said ? `Not “${sp.said.split(' · ')[0]}”` : '') }; }
  return { hd, big: sp.front, sub: iss && iss.partner ? `${iss.partner} said it.` : '' };
}
const issueTag = i => i ? (i.day ? pad2(i.day) : fmtShort(i.date)) : '';

function viewHome() {
  const last = S.issues[0], prev = S.issues[1];
  const d = new Date();
  const date = `${WD[d.getDay()]} ${d.getDate()} ${MON[d.getMonth()]} ${d.getFullYear()} · ${witch ? 'witch hour' : 'four inks'}`.toUpperCase();
  const no = last ? (last.day ? pad2(last.day) : pad2(S.issues.length)) : '00';
  const p = spellParts(today);
  const ly = (n, cls = '', inner = '') => { const [x, y, w, hh] = LAYERS[n]; return `<div class="ly ${cls}" style="left:${U(x)};top:${U(y)};width:${U(w)};height:${U(hh)}"><img src="${IMG(n)}" alt="">${inner}</div>`; };
  const sheetLabel = (n, i, lx, ly_, rot) => { const [x, y] = LAYERS[n]; return i ? tx(lx - x, ly_ - y, 13, 'ib', esc(issueTag(i)), { w: 800, rot }) : ''; };
  const el = h(`<div class="view home"><div class="print cropped">
    <img class="art" src="${IMG('home')}" alt="Zoi's print shop at night: Zoi pulls the press, Jupiter watches, Zip on the ink shelf, Eon at the window, Juno asleep on the rug">
    <div class="ov">
      <i class="glow"></i>
      ${ly('sheet1', 'sway s1', sheetLabel('sheet1', prev, 45, 250, -4))}
      ${ly('sheet2', 'sway s2', sheetLabel('sheet2', last, 101, 258, 3))}
      ${ly('eon', 'bob')}
      ${museFresh() || witch ? ly('moon-awake') : ly('moon-sleep')}
      ${ly('leg1', 'kick k1')}${ly('leg2', 'kick k2')}${ly('tail', 'flick')}
      ${ly('eyes-press', 'googly', '<i></i><i></i>')}
      ${ly('blink-zoi', 'blink b1')}${ly('blink-jup', 'blink b2')}${ly('blink-zoi2', 'blink b3')}${ly('blink-juno', 'blink b4')}
      <i class="drop"></i>${museFresh() || witch ? '' : '<span class="zz">z</span><span class="zz z2">z</span>'}
      ${late ? ly('yawn-zoi', 'yawn') + [[262, 262], [386, 300], [176, 284], [30, 282], [360, 486], [126, 352]].map(([x, y], i) => `<i class="spark" style="left:${U(x)};top:${U(y)};animation-delay:${(-i * .9).toFixed(1)}s"></i>`).join('') : ''}
      ${tx(24, witch ? 186 : 176, 7.2, 'k', esc(date), { ls: 1.3 })}
      ${tx(370, 24, 13, 'k', `NO. ${no}`, { ls: 1, w: 800, rot: 90 })}
      ${tx(31, 330, 6.6, 'ib', plural(S.spells.length, 'spell').toUpperCase(), { ls: 1.4 })}
      <div class="spelltext" data-st>
        <div class="hd ib">${esc(p.hd)}</div>
        <div class="big" data-big>${ib2(p.big)}</div>
        <div class="sub ib${p.cjk ? ' cjk' : ''}">${esc(p.sub)}</div>
      </div>
      ${hot(14, 280, 150, 154, 'href="#/english" aria-label="English"')}
      ${hot(268, 370, 124, 100, 'href="#/hexwork" aria-label="Hexwork"')}
      ${hot(286, 256, 104, 112, 'href="#/coven" aria-label="Coven"')}
      ${hot(186, 470, 176, 132, `href="#/flip?all=1" aria-label="Flip all spells"`)}
      ${hot(222, 404, 50, 78, 'href="javascript:void 0" data-jup aria-label="Jupiter remembers an old spell"')}
      ${hot(108, 392, 82, 216, 'href="javascript:void 0" data-paste aria-label="Print a new issue: paste today’s notes"')}
      ${hot(108, 610, 236, 108, today ? `href="#/flip?all=1&from=${today.id}" aria-label="Today’s spell"` : 'href="javascript:void 0" data-paste')}
      ${prev ? hot(36, 198, 46, 66, `href="#/issue/${prev.id}" aria-label="${esc(dayLabel(prev))}"`) : ''}
      ${last ? hot(92, 206, 46, 66, `href="#/issue/${last.id}" aria-label="${esc(dayLabel(last))}"`) : ''}
      ${hot(26, 452, 76, 200, 'href="javascript:void 0" data-menu aria-label="Menu"')}
      ${hot(14, 742, 246, 160, last ? `href="#/issue/${last.id}" aria-label="Read the newest issue"` : 'href="#/english"')}
      ${hot(262, 790, 90, 110, 'href="javascript:void 0" data-juno aria-label="Hear today’s spell"')}
    </div></div>
    <div class="blue roll-wrap">
      <div class="lbl" style="margin-top:0"><span>TONIGHT’S PRESS RUN</span><span>KEEP PULLING ↓</span></div>
      <div class="roll" data-roll></div>
      <i data-more-roll></i>
    </div>
    <div class="colophon">PRINTED AT NIGHT BY ZOI THE WITCH · KEPT OFFLINE · ZINE ${VERSION}</div>
  </div>`);
  pressRun(el);
  el.querySelectorAll('[data-paste]').forEach(b => b.onclick = e => { e.preventDefault(); pasteSheet(); });
  el.querySelector('[data-jup]').onclick = e => { e.preventDefault(); remember(el); };
  el.querySelector('[data-juno]').onclick = e => { e.preventDefault(); juno(el); };
  return el;
}
// the paper roll under the print: the press keeps printing spells as you pull
function rollItem(sp) {
  const iss = issueOf(sp), k = sp.type;
  let big = esc(k === 'curse' ? sp.front.split('\n')[0] : (k === 'trans' && sp.key ? sp.key : sp.front)), sub = '';
  if (k === 'trans' && sp.key) { const i = sp.front.toLowerCase().indexOf(sp.key.toLowerCase()); sub = i >= 0 ? esc(sp.front.slice(0, i)) + `<b>${esc(sp.front.slice(i, i + sp.key.length))}</b>` + esc(sp.front.slice(i + sp.key.length)) : esc(sp.front); }
  if (k === 'curse') { const ls = sp.front.split('\n').filter(Boolean); sub = ls.slice(1).map(esc).join(' · '); if (sp.said) sub += (sub ? '<br>' : '') + `<s>${esc(sp.said)}</s>`; }
  return `<a class="ri ${k}${sp.star ? ' starred' : ''}" href="#/flip?all=1&from=${sp.id}"><span class="rh"><span>${KIND[k].name.toUpperCase()} · ${esc(dayLabel(iss)).toUpperCase()}</span><i></i></span><span class="rb${big.length > 40 ? ' long' : ''}">${big}</span>${sub ? `<span class="rs">${sub}</span>` : ''}</a>`;
}
// The roll keeps its place: coming back from a card, everything is where it was, and only the spells looked at in
// the meantime are swapped for new ones. A fresh roll is printed when the app is opened again or a new issue comes in.
let run = null;   // { ids, y, left }
const keepPlace = () => { if (run) { run.y = scrollY; run.left = Date.now(); } };
function pressRun(el) {
  const roll = el.querySelector('[data-roll]'), more = el.querySelector('[data-more-roll]');
  if (!S.spells.length) { roll.innerHTML = '<div class="ri"><span class="rb">Nothing on the roll yet.</span><span class="rs">Tap Zoi at the press to print today’s notes.</span></div>'; return; }
  const back = run && run.y != null ? run : null, fresh = new Set();
  const recent = back ? back.ids : [];
  if (back) {
    const by = new Map(S.spells.map(s => [s.id, s])), taken = new Set(recent);
    recent.forEach((id, i) => {
      const sp = by.get(id); if (sp && !(sp.lastSeen > back.left)) return;
      const nu = draw(1, taken.size < S.spells.length ? taken : new Set([id]))[0]; if (!nu) return;
      recent[i] = nu.id; taken.add(nu.id); fresh.add(i);
    });
    roll.innerHTML = recent.filter(id => by.has(id)).map(id => rollItem(by.get(id))).join('');
    [...roll.children].forEach((n, i) => fresh.has(i) && n.classList.add('fresh'));
  }
  run = { ids: recent, y: back ? back.y : null };
  roll.addEventListener('click', e => { if (e.target.closest('.ri')) keepPlace(); });
  const add = () => {
    if (roll.children.length > 240) return;
    const batch = draw(Math.min(8, S.spells.length), new Set(recent.slice(-Math.min(15, S.spells.length - 1))));
    batch.forEach(s => recent.push(s.id));
    roll.insertAdjacentHTML('beforeend', batch.map(rollItem).join(''));
  };
  if (!back) { add(); add(); }
  let busy = false;
  const check = () => { if (busy || !more.isConnected) return; busy = true; requestAnimationFrame(() => { let n = 0; while (more.getBoundingClientRect().top < innerHeight * 2.5 && n++ < 4 && roll.children.length <= 240) add(); busy = false; }); };
  window.addEventListener('scroll', check, { passive: true });
  if ('IntersectionObserver' in window) new IntersectionObserver(check, { rootMargin: '1200px 0px' }).observe(more);
}
function fitBig(el) {
  const big = el.querySelector('[data-big]'); if (!big) return;
  const ov = el.querySelector('.ov'); const u = ov.clientWidth / 400;
  big.classList.remove('wrap');
  let s = 38; big.style.fontSize = U(s);
  while (big.offsetWidth > 206 * u && s > 20) { s -= 1; big.style.fontSize = U(s); }
  if (big.offsetWidth > 206 * u) {   // a whole sentence: let it wrap, and keep it inside the sheet
    big.classList.add('wrap'); s = 17; big.style.fontSize = U(s);
    while (big.offsetHeight > 58 * u && s > 11) { s -= 1; big.style.fontSize = U(s); }
    const sub = el.querySelector('.spelltext .sub'); if (sub) sub.style.display = 'none';
  }
}
function stageHome(el) {
  if (!el.isConnected) return;
  const pr = el.querySelector('.print');
  if ('IntersectionObserver' in window) new IntersectionObserver(es => pr.classList.toggle('still', !es[0].isIntersecting), { rootMargin: '-60% 0px 0px 0px' }).observe(pr);
  const go = () => {
    fitBig(el);
    const st = el.querySelector('[data-st]');
    if (playedHome || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) return;
    playedHome = true;
    [...st.children].forEach((c, i) => c.animate([{ opacity: 0, transform: 'translate(-14px,10px) scale(1.12)' }, { opacity: 1, transform: 'none' }], { duration: 420, delay: 260 + i * 160, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' }));
  };
  (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(go);
}
function juno(el) {
  if (!today) return toast('Nothing to read yet');
  const ov = el.querySelector('.ov');
  const m = h(`<span class="meow" style="left:${U(292)};top:${U(780)}">meow</span>`); ov.appendChild(m);
  m.animate([{ transform: 'translateY(8px) scale(.6)', opacity: 0 }, { transform: 'translateY(-6px)', opacity: 1, offset: .3 }, { transform: 'translateY(-22px)', opacity: 0 }], { duration: 1200, easing: 'ease-out' }).onfinish = () => m.remove();
  speak(speakText(today));
}
function oldSpell() {
  const now = Date.now();
  const pool = S.spells.filter(s => !today || s.id !== today.id);
  if (!pool.length) return null;
  const shortText = s => (s.type === 'trans' && s.key ? s.key : s.front.split('\n')[0]).length <= 30;
  const short = pool.filter(shortText).length ? pool.filter(shortText) : pool;
  const older = short.filter(s => now - (s.createdAt || now) > 2 * 864e5);
  const list = (older.length ? older : short).slice().sort((a, b) => (a.lastSeen || 0) - (b.lastSeen || 0));
  return list[Math.floor(Math.random() * Math.min(3, list.length))];
}
function remember(el) {
  const ov = el.querySelector('.ov');
  ov.querySelectorAll('.memory').forEach(n => n.remove());
  const sp = oldSpell();
  if (!sp) return toast('Jupiter has nothing to remember yet');
  let text = sp.type === 'trans' && sp.key ? sp.key : sp.front.split('\n')[0];
  if (text.length > 34) text = text.split(' ').slice(0, 5).join(' ') + '…';
  const bub = h(`<a class="memory" href="#/flip?all=1&from=${sp.id}"><small>Remember ${esc(dayLabel(issueOf(sp)))}?</small><b>${esc(text)}</b></a>`);
  ov.appendChild(bub);
  bub.animate([{ transform: 'translateY(10px) scale(.85)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 320, easing: 'cubic-bezier(.2,.8,.2,1)' });
  markSeen(sp);
  setTimeout(() => { if (bub.isConnected) bub.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 400 }).onfinish = () => bub.remove(); }, 6000);
}

function viewEnglish() {
  const c = { trans: 0, curse: 0, incant: 0 }; S.spells.forEach(s => c[s.type]++);
  const partners = [...new Set(S.issues.map(i => i.partner).filter(Boolean))];
  const sub = `${plural(S.spells.length, 'spell')} · ${plural(S.issues.length, 'issue')}${partners.length ? ' · with ' + partners.join(', ') : ''}`.toUpperCase();
  const nextDay = S.issues.length ? (Math.max(...S.issues.map(i => i.day || 0)) || S.issues.length) + 1 : 1;
  const flipAll = S.spells.length ? 'href="#/flip?all=1"' : 'href="javascript:void 0" data-paste';
  const tins = [['trans', 24], ['curse', 147], ['incant', 270]];
  const el = h(`<div class="view"><div class="print">
    <img class="art" src="${IMG('eng-top')}" alt="Zip's corner: a pile of printed spells under the lamp, and three tins of ink">
    <div class="ov">
      ${tx(24, 164, 7.6, 'k', esc(sub), { ls: 1.3 })}
      ${tx(222, 304, 18, 'io', `${S.spells.length} →`, { w: 800, end: true, rot: -1.5, ls: -.5 })}
      ${tins.map(([k, x]) => tx(x + 12, 500, 30, 'ib', c[k], { w: 800, ls: -1 })).join('')}
      ${hot(14, 18, 92, 36, 'href="#/" aria-label="Back to Zine"')}
      ${hot(338, 10, 56, 62, 'href="javascript:void 0" data-menu aria-label="Menu"')}
      ${hot(30, 252, 214, 100, flipAll + ' aria-label="Flip all"')}
      ${hot(236, 188, 158, 146, flipAll + ' aria-label="Zip: flip all"')}
      ${tins.map(([k, x]) => hot(x, 406, 106, 132, c[k] ? `href="#/flip?kind=${k}" aria-label="${KIND[k].name}"` : 'href="javascript:void 0"')).join('')}
    </div></div>
    <div class="blue">
      <div class="lbl"><span>ISSUES</span><span>${pad2(S.issues.length)}</span></div>
      ${S.issues.map((i, n) => { const k = S.spells.filter(s => inIssue(s, i.id)).length; return `<a class="ticket" href="#/issue/${i.id}"><span class="d ib">${esc(dayLabel(i))}</span>${n === 0 ? '<span class="stamp">NEW</span>' : ''}<span class="r ib"><small>${esc(fmtLong(i.date).replace(/ · /g, ' ').toUpperCase().replace(/ \d{4}$/, ''))}</small><b>${plural(k, 'spell')}</b></span></a>`; }).join('')}
      <button class="ticket next" data-paste style="width:100%">DAY ${pad2(nextDay)} PRINTS TONIGHT</button>
      ${S.heart.length ? `<a class="ticket heart" href="#/heart"><span class="d ib">By heart</span><span class="r ib"><b>${S.heart.length} →</b></span></a>` : ''}
    </div>
    <div class="colophon">ZIP’S CORNER · ZINE ${VERSION}</div>
  </div>`);
  el.querySelectorAll('[data-paste]').forEach(b => b.onclick = e => { e.preventDefault(); pasteSheet(); });
  return el;
}

const shortOf = s => s.type === 'trans' && s.key ? s.key : s.front.split('\n')[0];
// everything known by heart: out of the pile, still on record, one tap away from coming back
function viewHeart() {
  if (!S.heart.length) { location.hash = '#/english'; return h('<div></div>'); }
  const list = [...S.heart].sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  const el = h(`<div class="view"><div style="height:calc(100cqw / 40)"></div><div class="blue">
    <div class="topk"><a href="#/english">← English</a><button data-menu class="broom" aria-label="Menu">${ICON.broom}</button></div>
    <div style="margin-top:${U(18)}">${kb('By heart', 'bigk', `font-size:${U(84)}`)}</div>
    <div style="margin:${U(16)} 0 ${U(22)}"><span class="kick">${plural(list.length, 'spell')} you don’t need to see again</span></div>
    ${list.map(s => `<button class="ticket spellrow" data-id="${s.id}" style="width:100%;text-align:left"><span class="s ib">${esc(shortOf(s))}</span></button>`).join('')}
  </div><div class="colophon">PRINTED AT NIGHT BY ZOI THE WITCH</div></div>`);
  el.querySelectorAll('[data-id]').forEach(b => b.onclick = () => {
    const sp = S.heart.find(x => x.id === b.dataset.id);
    const { sheet, close } = openSheet(`<h3>${esc(shortOf(sp))}</h3>${sp.meaning || sp.note ? `<p style="margin:8px 0 0;font-family:var(--cjk)">${esc(sp.meaning || sp.note)}</p>` : ''}<div class="acts"><button class="btn" data-b>Bring it back</button><button class="chip" data-n>Leave it</button></div>`);
    sheet.querySelector('[data-n]').onclick = close;
    sheet.querySelector('[data-b]').onclick = async () => { close(); await setHeart(sp, false); render(); toast('Back in the pile'); };
  });
  return el;
}
function viewIssue(id) {
  const iss = S.issues.find(i => i.id === id);
  if (!iss) { location.hash = '#/english'; return h('<div></div>'); }
  const sps = S.spells.filter(s => inIssue(s, id)).sort((a, b) => ORDER[a.type] - ORDER[b.type] || a.order - b.order);
  let html = '';
  for (const k of Object.keys(KIND)) {
    const list = sps.filter(s => s.type === k); if (!list.length) continue;
    html += `<div class="kindhead"><img src="${IMG(KIND[k].emb)}" alt=""><b>${KIND[k].name}</b><span>${list.length}</span></div>`;
    html += list.map(s => `<a class="ticket spellrow${s.known ? ' known' : ''}" href="#/flip?issue=${id}&i=${sps.indexOf(s)}"><span class="s ib">${esc(k === 'trans' && s.key ? s.key : s.front.split('\n')[0])}</span>${s.star ? '<span class="m">★</span>' : ''}</a>`).join('');
  }
  const el = h(`<div class="view"><div style="height:calc(100cqw / 40)"></div><div class="blue">
    <div class="topk"><a href="#/english">← English</a><button data-menu class="broom" aria-label="Menu">${ICON.broom}</button></div>
    <div style="margin-top:${U(18)}">${kb(dayLabel(iss), 'bigk', `font-size:${U(92)}`)}</div>
    <div style="display:flex;justify-content:space-between;align-items:center;margin-top:${U(16)}"><span class="kick">${esc(fmtLong(iss.date))}${iss.partner ? ' · with ' + esc(iss.partner) : ''}</span><button class="kick" data-more aria-label="More" style="font-size:${U(14)}">•••</button></div>
    ${html}
    ${sps.length ? `<a class="pill" href="#/flip?issue=${id}&i=0"><span>Flip this issue</span><span>${sps.length} →</span></a>` : '<div class="empty">You know this whole issue by heart.</div>'}
  </div><div class="colophon">PRINTED AT NIGHT BY ZOI THE WITCH</div></div>`);
  el.querySelector('[data-more]').onclick = () => {
    const { sheet, close } = openSheet(`<div class="menu"><button data-del>Delete this issue <span>×</span></button></div>`);
    sheet.querySelector('[data-del]').onclick = () => { close(); confirmSheet(`Delete ${dayLabel(iss)} and its ${sps.length} spells?`, 'Delete', async () => {
      // spells that also belong to another day move there instead of being lost
      const gone = [], kept = [];
      for (const sp of S.all.filter(x => inIssue(x, id))) {
        const rest = [sp.issueId, ...(sp.alsoIn || [])].filter(x => x !== id);
        if (!rest.length) { gone.push(sp.id); continue; }
        sp.issueId = rest[0]; sp.alsoIn = rest.slice(1); kept.push(sp);
      }
      await db.delMany('spells', gone); await db.putMany('spells', kept); await db.del('issues', id); await load(); pickToday(); location.hash = '#/english'; }); };
  };
  return el;
}

/* ---------- flip ---------- */
function cardHTML(sp) {
  const iss = issueOf(sp);
  const r = rnd(hash(sp.id)); const tilt = ((r() - .5) * 2.4).toFixed(2);
  const day = esc(dayLabel(iss)).toUpperCase();
  const tapes = sp.star ? '<span class="tapes"><i></i><i></i></span>' : '';
  if (sp.type === 'trans') {
    let sentence = esc(sp.front);
    if (sp.key) { const i = sp.front.toLowerCase().indexOf(sp.key.toLowerCase()); if (i >= 0) sentence = esc(sp.front.slice(0, i)) + `<span class="hl">${esc(sp.front.slice(i, i + sp.key.length))}</span>` + esc(sp.front.slice(i + sp.key.length)); }
    const n = sp.front.length; const fs = n <= 40 ? 38 : n <= 70 ? 32 : n <= 100 ? 27 : 23;
    return `<div class="card" style="transform:rotate(${tilt}deg)">${tapes}
      <div class="lab ib"><span>TRANSFIGURATION</span><span>${day}</span></div>
      <div class="big ib" style="font-size:${fs}px">${sentence}</div>
      ${sp.note ? `<div class="note ib">${esc(sp.note)}</div>` : ''}
      <img class="emb" src="${IMG('zip-cape')}" alt="">
      ${sp.said ? `<div class="said ib"><b>YOU SAID</b><s>${esc(sp.said)}</s></div>` : ''}
    </div>`;
  }
  if (sp.type === 'curse') {
    const lines = sp.front.split('\n').filter(Boolean);
    const m = Math.max(...lines.map(l => l.length)); const fs = lines.length > 4 ? 21 : m <= 18 ? 30 : m <= 26 ? 25 : 21;
    return `<div class="card curse" style="transform:rotate(${tilt}deg)">${tapes}
      <div class="lab"><span>COUNTER-CURSE</span><span>${day}</span></div>
      <div class="rights" style="font-size:${fs}px">${lines.map(l => `<div>${esc(l)}</div>`).join('')}</div>
      ${sp.rule ? `<div class="rule">${esc(sp.rule)}</div>` : ''}
      ${sp.note ? `<div class="expl" data-expl>${esc(sp.note)}</div>` : ''}
      <div class="corner"></div>
      ${sp.said ? `<div class="wrong"><b>THE CURSE</b>${esc(sp.said)}</div>` : ''}
      <img class="emb" src="${IMG('shoe')}" alt="">
    </div>`;
  }
  const n = sp.front.length; const fs = n <= 12 ? 52 : n <= 22 ? 44 : n <= 34 ? 36 : 29;
  const specks = Array.from({ length: 10 }, (_, k) => `<i style="left:${(k % 2 ? 90 + r() * 5 : 3 + r() * 4).toFixed(1)}%;top:${(14 + r() * 70).toFixed(1)}%;transform:rotate(${Math.round(r() * 180)}deg)"></i>`).join('');
  return `<div class="card incant" style="transform:rotate(${tilt}deg)">${tapes}
    <span class="specks">${specks}</span>
    <div class="lab ib"><span>INCANTATION</span><span>${iss && iss.partner ? esc(iss.partner).toUpperCase() + ' · ' : ''}${day}</span></div>
    <div class="phrase" style="font-size:${fs}px">${ib2(sp.front)}</div>
    <div class="mean ib">${esc(sp.meaning || '')}</div>
    <img class="emb" src="${IMG('mandrake2')}" alt="">
    ${iss && iss.partner ? `<span class="who ib">${esc(iss.partner)} said it</span>` : ''}
  </div>`;
}

function viewFlip(params) {
  let deck = [], idx = 0, mode = 'all', kindF = null;
  if (params.get('issue')) {
    mode = 'issue';
    deck = S.spells.filter(s => inIssue(s, params.get('issue'))).sort((a, b) => ORDER[a.type] - ORDER[b.type] || a.order - b.order);
    idx = Math.min(+params.get('i') || 0, deck.length - 1);
  } else if (params.get('kind')) {
    mode = 'kind'; kindF = params.get('kind');
    deck = draw(40, new Set(), kindF);
  } else {
    const first = S.spells.find(s => s.id === params.get('from'));
    deck = first ? [first, ...draw(29, new Set([first.id]))] : draw(30);
  }
  if (!deck.length) { location.hash = '#/'; return h('<div></div>'); }
  const el = h(`<div class="flip">
    <div class="bar"><button data-close aria-label="Close">✕</button><span data-count></span></div>
    <div class="deck" data-deck></div>
    <div class="tools">
      <button class="st star" data-star aria-label="Star">${ICON.star}</button>
      <button class="st speak" data-speak aria-label="Hear it">${ICON.speak}</button>
      <span class="sp"></span>
      <button class="know" data-known>Know it</button>
      <button class="more" data-edit aria-label="Edit">•••</button>
    </div>
    <div class="hint">SWIPE FOR THE NEXT · TAP TO HEAR IT</div>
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
    el.querySelector('[data-count]').textContent = mode === 'issue' ? `${dayLabel(issueOf(sp)).toUpperCase()} · ${pad2(idx + 1)} / ${pad2(deck.length)}` : mode === 'kind' ? `${KIND[kindF].name.toUpperCase()} · ${pad2(idx + 1)}` : `ENGLISH · ${pad2(idx + 1)}`;
    el.querySelector('[data-star]').classList.toggle('on', !!sp.star);
    const ex = node.querySelector('[data-expl]'); if (ex) ex.onclick = e => { e.stopPropagation(); ex.classList.toggle('open'); };
    markSeen(sp);
  }
  function go(d) {
    const n = idx + d;
    if (n < 0) return bounce();
    if (n >= deck.length) {
      if (mode !== 'issue') { const more = draw(20, new Set(deck.slice(-15).map(s => s.id)), kindF); if (!more.length) return bounce(); deck.push(...more); }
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
  el.querySelector('[data-star]').onclick = async () => {
    const s = cur(); s.star = !s.star; s.updatedAt = Date.now(); await db.put('spells', s);
    el.querySelector('[data-star]').classList.toggle('on', s.star);
    const c = deckEl.firstElementChild; if (!c) return;
    if (s.star) { const t = h('<span class="tapes"><i></i><i></i></span>'); c.prepend(t); t.querySelectorAll('i').forEach((i, k) => i.animate([{ opacity: 0, translate: `0 -30px` }, { opacity: .82, translate: '0 0' }], { duration: 340, delay: k * 90, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' })); }
    else c.querySelectorAll('.tapes').forEach(t => t.remove());
  };
  let leaving = false;
  el.querySelector('[data-known]').onclick = async () => {     // known by heart: it leaves the pile for good
    if (leaving) return; leaving = true;
    const s = cur(), at = idx, c = deckEl.firstElementChild;
    await setHeart(s, true);
    toast('Known by heart', 'Undo', async () => { await setHeart(S.all.find(x => x.id === s.id) || s, false); if (!el.isConnected) return render(); deck.splice(Math.min(at, deck.length), 0, S.spells.find(x => x.id === s.id)); idx = Math.min(at, deck.length - 1); paint(); });
    const next = () => {
      leaving = false; if (!el.isConnected) return;
      const before = deck.slice(0, idx).filter(x => x.id !== s.id).length; deck = deck.filter(x => x.id !== s.id); idx = before;
      if (idx >= deck.length && mode !== 'issue') deck.push(...draw(20, new Set(deck.slice(-15).map(x => x.id)), kindF));
      if (!deck.length) { location.hash = '#/english'; return; }
      idx = Math.min(idx, deck.length - 1); paint(1);
    };
    if (!c) return next();
    const base = c.style.transform;
    c.animate([{ transform: base }, { transform: `${base} scale(.42) rotate(-10deg)`, offset: .35 }, { transform: 'translate(70vw,-80vh) scale(.08) rotate(32deg)', opacity: 0 }], { duration: 760, easing: 'cubic-bezier(.4,0,.6,1)', fill: 'forwards' }).onfinish = next;
  };
  el.querySelector('[data-edit]').onclick = () => editSheet(cur(), deleted => {
    if (deleted) { deck.splice(idx, 1); if (!deck.length) { location.hash = '#/'; return; } idx = Math.min(idx, deck.length - 1); }
    else deck[idx] = S.spells.find(s => s.id === deck[idx].id) || deck[idx];
    paint();
  });
  flipState = { key: e => { if (e.key === 'ArrowRight') go(1); if (e.key === 'ArrowLeft') go(-1); } };
  setTimeout(() => paint(), 0);
  return el;
}

/* ---------- Hexwork: Eon's interactive lessons, kept by topic ---------- */
// Every topic is a LAB with a print of its own (LABS). A topic without one yet gets its name in big type.
const LABS = [
  { id: 'photography', is: /photo/i, name: 'PHOTOGRAPHY LAB', alt: 'The moon sits for its passport photo and shuts its eye at every flash; the photographer is hidden under the cloth' },
  { id: 'collage', is: /collage/i, name: 'COLLAGE LAB', alt: 'A cat has cut itself out of a sheet of gingham paper and is trying on other parts' },
  { id: 'melanie', is: /melanie|martinez/i, name: 'MELANIE LAB', alt: 'A doll’s house with bows cries out of its windows; a black cat goes to work by teacup' },
  { id: 'riso', is: /\briso(graph\w*)?\b/i, name: 'RISO LAB', alt: 'Ghosts tired of being white queue up to be printed with flowers for tonight’s party; the inks miss a little, and one ghost’s eyes have gone ahead' }];
const labOf = name => LABS.find(x => x.is.test(name || ''));
const labName = name => { const n = (name || '').trim().replace(/\s+/g, ' '); if (!n) return ''; const L = labOf(n); return L ? L.name : n.toUpperCase().replace(/\s*LAB$/, '') + ' LAB'; };
const slug = name => encodeURIComponent(labName(name).replace(/ LAB$/, '').toLowerCase().replace(/\s+/g, '-'));
const same = (a, b) => labName(a) === labName(b);
const inOrder = (a, b) => (a.no || 999) - (b.no || 999) || a.createdAt - b.createdAt;
function topics() {
  const by = new Map();
  for (const l of S.lessons) { const n = labName(l.topic); if (!n) continue; if (!by.has(n)) by.set(n, { name: n, id: slug(n), lab: labOf(n), list: [] }); by.get(n).list.push(l); }
  return [...by.values()].map(t => { t.list.sort(inOrder); t.at = Math.max(...t.list.map(l => Math.max(l.opened || 0, l.createdAt || 0))); t.next = t.list.find(l => !l.opened); return t; }).sort((a, b) => b.at - a.at);
}
const loose = () => S.lessons.filter(l => !l.topic).sort(inOrder);
async function putIn(list, name) {
  for (const l of list) { l.topic = labName(name); l.updatedAt = Date.now(); }
  await db.putMany('lessons', list); await load();
}
// the print of a topic; without a drawing, its name fills the sheet
const banner = t => t.lab ? `<img class="lab" src="${IMG('lab-' + t.lab.id)}" alt="${esc(t.name)}. ${esc(t.lab.alt)}">`
  : `<span class="lab plain">${t.name.split(' ').map((w, i, a) => `<b${i < a.length - 1 ? ' class="ib"' : ''} style="font-size:${U(Math.min(104, Math.floor(530 / w.length)))}">${esc(w)}</b>`).join('')}</span>`;
// choose a topic: tap one that exists, or write a new one
function topicPicker(pre) {
  const ts = topics();
  const box = h(`<div class="pick"><label>Topic</label>${ts.length ? `<div class="chips">${ts.map(t => `<button class="chip" data-t="${esc(t.name)}">${esc(t.name)}</button>`).join('')}</div>` : ''}<input type="text" placeholder="${ts.length ? 'or a new topic' : 'PHOTOGRAPHY LAB'}" maxlength="28"></div>`);
  const inp = box.querySelector('input'); const paint = () => box.querySelectorAll('.chip').forEach(b => b.classList.toggle('on', same(b.dataset.t, inp.value)));
  box.querySelectorAll('.chip').forEach(b => b.onclick = () => { inp.value = same(inp.value, b.dataset.t) ? '' : b.dataset.t; paint(); });
  inp.oninput = paint; inp.value = pre || ''; paint();
  return { box, value: () => inp.value.trim() };
}
function pickTopicSheet(list, pre, done) {
  const p = topicPicker(pre);
  const wrap = h(`<div><h3>${list.length > 1 ? `Sort ${list.length} lessons` : 'Sort this lesson'}</h3><div class="acts"><button class="btn wide" data-s><span>Put it there</span><span>→</span></button></div></div>`);
  wrap.insertBefore(p.box, wrap.lastElementChild);
  const { close } = openSheet(wrap);
  wrap.querySelector('[data-s]').onclick = async () => { const n = p.value(); if (!n) return p.box.querySelector('input').focus(); await putIn(list, n); close(); done(n); };
}
function lessonFound(found, wrap, close) {
  const out = wrap.querySelector('.out'), many = found.length > 1;
  const cur = l => S.lessons.find(x => x.title === l.title), old = found.filter(cur).length;
  out.innerHTML = `<p class="muted" style="font-size:13px;margin-top:14px">${many ? `${found.length} lessons` : 'A lesson'} for Hexwork</p>
    <div class="prev">${found.map(l => `<div class="it"><span class="k">${l.no ? 'LESSON ' + pad2(l.no) : 'LESSON'}</span><span>${esc(l.title)}</span></div>`).join('')}</div>
    ${found.some(l => l.cut) ? '<p style="font-size:13px;color:var(--O);font-weight:700">The end of the page is missing. Copy the whole code again if the lesson doesn’t work.</p>' : ''}
    <div class="acts"><button class="btn wide" data-save><span>${old === found.length ? (many ? 'Replace the old ones' : 'Replace the old one') : 'Let it out'}</span><span>→</span></button></div>`;
  const known = cur(found[0]); const named = found.find(l => l.topic);
  const p = topicPicker((named && (!known || !known.topic || topics().some(t => same(t.name, named.topic))) && named.topic) || (known && known.topic) || (topics()[0] || {}).name || '');
  out.insertBefore(p.box, out.lastElementChild);
  out.querySelector('[data-save]').onclick = async () => {
    const now = Date.now(), topic = p.value(), had = topics().find(t => same(t.name, topic));
    let top = had ? had.list.reduce((n, x) => Math.max(n, x.no || 0), 0) : 0;
    await db.putMany('lessons', found.map((l, i) => { const c = S.lessons.find(x => x.title === l.title && (!x.topic || !topic || same(x.topic, topic))); const no = l.no || (c && c.no) || ++top;
      return { id: c ? c.id : db.uid('h'), no, date: l.date || (c && c.date) || localDate(), title: l.title, theme: l.theme, topic: labName(topic), points: l.points, cover: l.cover, html: l.html, css: '', opened: c ? c.opened || 0 : 0, createdAt: c ? c.createdAt : now + i, updatedAt: now }; }));
    await load(); close();
    const to = topic ? '#/hexwork/t/' + slug(topic) : '#/hexwork/loose';
    if (location.hash === to) render(); else location.hash = to;
    toast(many ? `${found.length} lessons brought in` : 'Eon brought it in');
  };
}
const imp = k => `<img class="imp" src="${IMG('imp' + (k % 3 + 1))}" alt="">`;
const coverImg = l => l.cover ? `<img src="data:image/svg+xml;charset=utf-8,${encodeURIComponent(l.cover)}" alt="">` : '';
function viewHexwork() {
  const ts = topics(), lo = loose(), n = S.lessons.length;
  const el = h(`<div class="view"><div class="print">
    <img class="art" src="${IMG('hex-top')}" alt="Eon holds up a long sheet of homework; the shapes printed on it have opened their eyes and are walking off the paper, while Juno watches from behind the desk">
    <div class="ov">
      ${tx(24, 162, 7.6, 'k', n ? `${ts.length ? plural(ts.length, 'topic').toUpperCase() + ' · ' : ''}${plural(n, 'lesson').toUpperCase()}` : 'EON IS ON HIS WAY', { ls: 1.3 })}
      ${hot(14, 18, 92, 36, 'href="#/" aria-label="Back to Zine"')}
      ${hot(338, 10, 56, 62, 'href="javascript:void 0" data-menu aria-label="Menu"')}
      ${hot(304, 112, 90, 100, 'href="javascript:void 0" data-paste aria-label="Bring in a new lesson"')}
    </div></div>
    <div class="blue">
      ${ts.map(t => `<a class="topic" href="#/hexwork/t/${t.id}">${banner(t)}<span class="tx"><span>${t.next ? `NEXT ${pad2(t.next.no || 0)}` : 'ALL OPENED'}</span><b>${t.next ? esc(t.next.title) : ''}</b><span>${plural(t.list.length, 'lesson').toUpperCase()} →</span></span></a>`).join('')}
      ${lo.length ? `<a class="ticket" href="#/hexwork/loose"><span class="d ib">Loose sheets</span><span class="r ib"><b>${lo.length} →</b></span></a>` : ''}
      <button class="ticket next" data-paste style="width:100%">PASTE LESSONS FROM EON</button>
    </div>
    <div class="colophon">SET BY EON · ZINE ${VERSION}</div>
  </div>`);
  el.querySelectorAll('[data-paste]').forEach(b => b.onclick = e => { e.preventDefault(); pasteSheet(); });
  return el;
}
// one topic: its print on top, then every lesson from first to last with its cover
function viewTopic(id) {
  const t = topics().find(x => x.id === encodeURIComponent(decodeURIComponent(id || '')));
  if (!t) { location.hash = '#/hexwork'; return h('<div></div>'); }
  const back = lastLesson; lastLesson = null;
  const el = h(`<div class="view"><div style="height:calc(100cqw / 40)"></div><div class="blue">
    <div class="topk"><a href="#/hexwork">← Hexwork</a><button data-more aria-label="More" style="letter-spacing:.1em">•••</button></div>
    <div class="topic one">${banner(t)}</div>
    ${t.list.map(l => `<a class="hexcard" data-l="${l.id}" href="#/hexwork/${l.id}">
      <span class="hh"><span>LESSON ${pad2(l.no || 0)}</span><span>${l.opened ? 'OPENED' : l === t.next ? 'NEXT' : ''}</span></span>
      ${l.cover ? `<span class="hc">${coverImg(l)}</span>` : ''}
      <span class="ht">${esc(l.title)}</span>
      ${l.points.map((p, k) => `<span class="hp">${imp(k)}<span><b>${esc(p.t)}</b>${p.d ? `<i>${esc(p.d)}</i>` : ''}</span></span>`).join('')}
      <span class="hgo"><span>${l.opened ? 'PLAY IT AGAIN' : 'OPEN THE LESSON'}</span><span>→</span></span></a>`).join('')}
    <button class="ticket next" data-paste style="width:100%">PASTE THE NEXT LESSON</button>
  </div><div class="colophon">SET BY EON</div></div>`);
  // coming back from a lesson: carry on where it was
  const at = back && el.querySelector(`[data-l="${back}"]`);
  if (at) setTimeout(() => at.scrollIntoView({ block: 'center' }), 0);
  el.querySelectorAll('[data-paste]').forEach(b => b.onclick = () => pasteSheet());
  el.querySelector('[data-more]').onclick = () => {
    const { sheet, close } = openSheet(`<h3>${esc(t.name)}</h3><label>Name</label><input type="text" maxlength="28" value="${esc(t.name)}"><div class="acts"><button class="btn" data-s>Save</button><button class="chip" data-del>Delete topic</button></div>`);
    sheet.querySelector('[data-s]').onclick = async () => { const n = sheet.querySelector('input').value.trim(); if (!n) return; await putIn(t.list, n); close(); if (slug(n) === t.id) render(); else location.replace('#/hexwork/t/' + slug(n)); };
    sheet.querySelector('[data-del]').onclick = () => { close(); confirmSheet(`Delete “${t.name}” and its ${plural(t.list.length, 'lesson')}?`, 'Delete', async () => { await db.delMany('lessons', t.list.map(l => l.id)); await load(); location.hash = '#/hexwork'; }); };
  };
  return el;
}
let lastLesson = null;
// lessons without a topic yet: tick the ones that belong together, then name it
function viewLoose() {
  const list = loose(); if (!list.length) { location.hash = '#/hexwork'; return h('<div></div>'); }
  const sel = new Set();
  const el = h(`<div class="view"><div style="height:calc(100cqw / 40)"></div><div class="blue" style="padding-bottom:${U(90)}">
    <div class="topk"><a href="#/hexwork">← Hexwork</a><button data-all>Select all</button></div>
    <div style="margin:${U(18)} 0 ${U(12)}">${kb('Loose', 'bigk', `font-size:${U(70)}`)}<br>${kb('sheets', 'bigk', `font-size:${U(70)}`)}</div>
    <div class="kick" style="margin-bottom:${U(18)}">Tap the ones that belong together</div>
    ${list.map(l => `<button class="loose" data-id="${l.id}"><span class="lc">${coverImg(l)}</span><span class="lt ib">${esc(l.title)}</span><span class="tick" aria-hidden="true"></span></button>`).join('')}
    </div><div class="sortbar" hidden><button class="btn wide" data-sort><span></span><span>→</span></button></div></div>`);
  const bar = el.querySelector('.sortbar');
  const paint = () => { el.querySelectorAll('.loose').forEach(b => { b.classList.toggle('on', sel.has(b.dataset.id)); }); bar.hidden = !sel.size; bar.querySelector('span').textContent = `Sort ${plural(sel.size, 'lesson')}`; };
  el.querySelectorAll('.loose').forEach(b => b.onclick = () => { const id = b.dataset.id; if (sel.has(id)) sel.delete(id); else sel.add(id); paint(); });
  el.querySelector('[data-all]').onclick = () => { if (sel.size === list.length) sel.clear(); else list.forEach(l => sel.add(l.id)); paint(); };
  bar.querySelector('[data-sort]').onclick = () => pickTopicSheet(list.filter(l => sel.has(l.id)), '', n => { toast(`Sorted into ${labName(n)}`); if (loose().length) render(); else location.hash = '#/hexwork'; });
  return el;
}
function viewLesson(id) {
  const l = S.lessons.find(x => x.id === id);
  if (!l) { location.hash = '#/hexwork'; return h('<div></div>'); }
  const t = l.topic && topics().find(x => same(x.name, l.topic)), at = t ? t.list.indexOf(l) : -1, prev = t && t.list[at - 1], next = t && t.list[at + 1];
  const home = t ? '#/hexwork/t/' + t.id : '#/hexwork/loose';
  l.opened = Date.now();
  db.put('lessons', l); lastLesson = l.id;
  const el = h(`<div class="reader"><div class="bar"><a href="${home}">← ${esc(t ? t.name : 'Loose sheets')}</a><button data-more aria-label="More">•••</button></div>
    ${prev || next ? `<div class="turn">${prev ? `<a href="#/hexwork/${prev.id}" class="pv">← ${pad2(prev.no || 0)}</a>` : ''}${next ? `<a href="#/hexwork/${next.id}" class="nx"><b>${pad2(next.no || 0)}</b><span>${esc(next.title)}</span><i>→</i></a>` : '<span class="nx end">That was the last one so far.</span>'}</div>` : ''}</div>`);
  const fr = document.createElement('iframe');
  fr.setAttribute('sandbox', 'allow-scripts'); fr.title = l.title; fr.srcdoc = runnable(l);
  el.insertBefore(fr, el.children[1] || null);
  const keep = async e => {
    if (!fr.isConnected) return window.removeEventListener('message', keep);
    const c = e.source === fr.contentWindow && e.data && e.data.hexcss;
    if (typeof c !== 'string' || c.length > 400000 || l.css) return;
    window.removeEventListener('message', keep);
    l.css = c; await db.put('lessons', l);
  };
  setTimeout(() => window.addEventListener('message', keep), 0);
  el.querySelector('[data-more]').onclick = () => {
    const { sheet, close } = openSheet(`<div class="menu"><button data-again>Start it over <span>↺</span></button><button data-move>Move to another topic <span>→</span></button><button data-del>Delete this lesson <span>×</span></button></div>`);
    sheet.querySelector('[data-again]').onclick = () => { close(); fr.srcdoc = runnable(l); };
    sheet.querySelector('[data-move]').onclick = () => { close(); setTimeout(() => pickTopicSheet([l], l.topic, n => { toast(`Sorted into ${labName(n)}`); location.hash = '#/hexwork/t/' + slug(n); }), 300); };
    sheet.querySelector('[data-del]').onclick = () => { close(); confirmSheet(`Delete “${l.title}”?`, 'Delete', async () => { await db.del('lessons', l.id); await load(); location.hash = home; }); };
  };
  return el;
}
// lessons saved before topics existed: use the series name printed on the page, if there is one
async function sortOldLessons() {
  const todo = S.lessons.filter(l => l.topic === undefined); if (!todo.length) return;
  for (const l of todo) { const r = readLesson(l.html); const n = (r && r.topic) || ''; if (n) await putIn([l], n); else { l.topic = ''; await db.put('lessons', l); } }
  await load();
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
  else if (parts[0] === 'heart') v = viewHeart();
  else if (parts[0] === 'flip') v = viewFlip(params);
  else if (parts[0] === 'hexwork') v = parts[1] === 't' ? viewTopic(parts[2]) : parts[1] === 'loose' ? viewLoose() : parts[1] ? viewLesson(parts[1]) : viewHexwork();
  else if (parts[0] === 'coven') v = parts[1] ? viewMuse(parts[1]) : viewCoven();
  else v = viewHome();
  const token = ++renderToken;
  // swap only once the new page's pictures are decoded, so it never flashes empty
  const imgs = [...v.querySelectorAll('img.art')];
  const ready = Promise.race([Promise.all(imgs.map(i => i.decode ? i.decode().catch(() => {}) : 0)), new Promise(r => setTimeout(r, 500))]);
  ready.then(() => { if (token !== renderToken) return; swap(v, parts); });
}
let renderToken = 0;
function swap(v, parts) {
  $app.innerHTML = ''; $app.appendChild(v);
  v.querySelectorAll('[data-menu]').forEach(b => b.onclick = e => { e.preventDefault(); menuSheet(); });
  if (parts[0] !== 'flip') {
    const y = v.classList.contains('home') && run ? run.y : null;   // back from a card on the roll: same spot
    window.scrollTo(0, y || 0);
    if (run) { run.y = null; if (!v.classList.contains('home')) run = null; }
  }
  if (parts[0] !== 'flip' && v.classList.contains('home')) requestAnimationFrame(() => stageHome(v));
}
// keep every picture decoded in memory for the whole visit
const ART_NAMES = ['home', ...Object.keys(LAYERS), 'cov-top', 'eng-top', 'hex-top', 'flip-bg', 'tile', 'zip-cape', 'shoe', 'mandrake2', 'imp1', 'imp2', 'imp3', ...LABS.map(l => 'lab-' + l.id)];
let ART = [];
function warmArt() { ART = ART_NAMES.map(n => { const i = new Image(); i.src = IMG(n); return i; }); return Promise.all(ART.map(i => i.decode().catch(() => {}))); }
document.addEventListener('keydown', e => flipState && flipState.key(e));
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
window.addEventListener('hashchange', render);

let hiddenAt = 0;
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { hiddenAt = Date.now(); return; }
  if (hiddenAt && Date.now() - hiddenAt > 10 * 60e3 && !(location.hash.slice(1) || '/').startsWith('/flip')) { run = null; pickToday(true); if ((location.hash || '#/') === '#/') render(); }
  checkUpdate();
  modeTick();
});
function modeTick() { const before = `${witch}|${late}`; if (applyMode() !== before) { warmArt(); if (!/^#\/(flip|hexwork\/h)/.test(location.hash)) render(); } }
setInterval(modeTick, 60e3);

/* ---------- service worker ---------- */
let swReg = null;
function checkUpdate() { if (swReg) swReg.update().catch(() => {}); }
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(r => { swReg = r; r.update().catch(() => {}); }).catch(() => {});
  // once things are quiet, let the service worker keep a copy of every picture (both colour modes) for offline use
  navigator.serviceWorker.ready.then(reg => setTimeout(() => {
    const urls = [false, true].flatMap(w => ART_NAMES.map(n => IMG(n, w))).concat([`img/grain.png?a=${ART_V}`]);
    reg.active && reg.active.postMessage({ type: 'art', v: ART_V, urls: [...new Set(urls)] });
  }, 4000)).catch(() => {});
  let reloaded = false; const hadController = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController || reloaded || document.querySelector('.sheet.show,.spread,.reader')) return;
    reloaded = true; location.reload();
  });
}

(async function start() {
  try { if (navigator.storage && navigator.storage.persist) await navigator.storage.persist(); } catch (e) {}
  await load();
  const merged = await mergeRepeats();
  await sortOldLessons();
  pickToday(true); render();
  if (merged) setTimeout(() => toast(`${merged} repeated ${merged === 1 ? 'spell' : 'spells'} merged`), 900);
  setTimeout(warmArt, 1200);
})();
