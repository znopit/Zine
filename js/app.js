import * as db from './db.js';
import { parseSummary } from './parse.js';

export const VERSION = 'v2';
export const BUILT = '2026-12-15';

const KIND = {
  trans: { name: 'Transfiguration', emb: 'zip' },
  curse: { name: 'Counter-curse', emb: 'horseshoe' },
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
  return `<div class="top">${left || `<a class="logo" href="#/">Zine</a>`}<button class="menu-btn" data-menu>MENU <i></i></button></div>`;
}

// where things sit on the poster, in its 400 x 552 drawing units
const PST = { w: 400, h: 552, zines: [200, 312], slots: [[94, 205, -5], [306, 205, 5], [35, 199, 4], [365, 199, -4]] };
let playedHome = false; // the letters fly once per time the app is opened

function spellLetters(text, a, b) {
  return text.split(' ').map(w => `<span class="word">${[...w].map(c => `<span class="lt inked" style="--ia:${a};--ib:${b}" data-t="${esc(c)}">${esc(c)}</span>`).join('')}</span>`).join(' ');
}

function homeSpell(sp) {
  if (!sp) return `<div class="spellhead"><span>Today’s spell</span><span class="muted">Nothing printed yet</span></div>
    <div class="spellline" data-line style="font-size:56px">${spellLetters('first spell', PAIRS[1][0], PAIRS[1][1])}</div>
    <p class="spellsub">Paste today’s wrap-up from Eon and it will be printed here.</p>
    <div class="spellrow"><button class="btn" data-paste>Paste today’s notes <span>→</span></button></div>`;
  const [a, b] = pairOf(sp); const iss = issueOf(sp);
  let big, sub = '';
  if (sp.type === 'trans') { big = sp.key || sp.front; if (sp.key) sub = sp.front; }
  else if (sp.type === 'curse') { const ls = sp.front.split('\n'); big = ls[0]; sub = ls.slice(1).join(' · '); }
  else { big = sp.front; sub = iss && iss.partner ? `${iss.partner} said it.` : ''; }
  const size = big.length > 22 ? 40 : big.length > 14 ? 48 : 60;
  return `<div class="spellhead"><span>Today’s spell</span><span class="muted">${KIND[sp.type].name} · ${esc(dayLabel(iss))}</span></div>
    <div class="spellline" data-line style="font-size:${size}px">${spellLetters(big, sp.type === 'curse' ? '#1F1D26' : a, sp.type === 'curse' ? a : b)}</div>
    ${sub ? `<p class="spellsub">${esc(sub)}</p>` : ''}
    <div class="spellrow"><span class="faint" style="font-size:12px">Tap the black cat to hear it</span><a class="link" href="#/flip?all=1&from=${sp.id}">Flip all ${S.spells.length} →</a></div>`;
}

function viewHome() {
  const cnt = S.spells.length, iss = S.issues.length, g = S.gazette.length;
  const recent = S.issues.slice(0, 4);
  const prints = recent.map((i, k) => {
    const [x, y, rot] = PST.slots[k]; const [a] = PAIRS[hash(i.id) % PAIRS.length];
    return `<a class="clip" href="#/issue/${i.id}" style="left:${x / PST.w * 100}%;top:${y / PST.h * 100}%;--r:${rot}deg" aria-label="${esc(dayLabel(i))}"><i class="pin"></i><span class="sheetp grain" style="background:${a}"></span><span class="dn">${esc(i.day ? pad2(i.day) : fmtShort(i.date))}</span></a>`;
  }).join('');
  const el = h(`<div class="view home">
    ${topBar()}
    <h1 class="giant">Zine<span class="dash"></span></h1>
    <div class="by"><span class="g">by </span><span class="z">Zoi</span></div>
    <div class="poster" data-poster>
      <img src="img/poster.webp" alt="Witch Zoi holding a stack of zines, with Eon the sparkle and a drying line">
      ${prints}
      <button class="whitecat" data-white aria-label="The white cat remembers an old spell"><img src="img/white-cat.webp" alt=""></button>
    </div>
    <section class="spell" data-spell>
      <button class="blackcat" data-black aria-label="Hear today’s spell"><img src="img/cat-hat.webp" alt=""></button>
      <img class="paw" data-paw src="img/paw.webp" alt="">
      ${homeSpell(today)}
    </section>
    <div class="sec" style="margin-top:64px"><span>On the rack</span><span>(03)</span></div>
    <a class="rackrow" href="#/english"><span class="pic"><img src="img/cat-hat.webp" alt="" style="height:76px"></span><span class="nm"><b>English<sup class="n">01</sup></b><small>${iss} issue${iss === 1 ? '' : 's'} · ${cnt} spell${cnt === 1 ? '' : 's'}</small></span><span class="ar">→</span></a>
    <a class="rackrow" href="#/gazette"><span class="pic"><img src="img/eon.webp" alt="" style="width:78px"></span><span class="nm"><b>Gazette<sup class="n">02</sup></b><small>${g ? `${g} issue${g === 1 ? '' : 's'} · latest ${fmtShort(S.gazette[0].date)}` : 'Waiting for Eon'}</small></span><span class="ar">→</span></a>
    <div class="rackrow off"><span class="pic"><img src="img/moon.webp" alt="" style="width:46px;opacity:.45"></span><span class="nm"><b>Alchemy<sup class="n">03</sup></b><small>Not printed yet</small></span></div>
    <div class="foot"><span>Kept offline, on this device.</span><button class="chip" data-paste>Paste today</button></div>
    <div class="ver">ZINE ${VERSION}</div>
  </div>`);
  el.querySelectorAll('[data-paste]').forEach(b => b.onclick = e => { e.stopPropagation(); pasteSheet(); });
  el.querySelector('[data-black]').onclick = () => blackCat(el);
  el.querySelector('[data-white]').onclick = () => whiteCat(el);
  requestAnimationFrame(() => requestAnimationFrame(() => stageHome(el)));
  return el;
}

// letters fly out of the zines Zoi is holding, then the cat puts a paw on the last one. Runs once.
function stageHome(el) {
  const line = el.querySelector('[data-line]'), spell = el.querySelector('[data-spell]'), poster = el.querySelector('[data-poster]');
  if (!line || !spell || !poster || !el.isConnected) return;
  const letters = [...line.querySelectorAll('.lt')];
  const sr = spell.getBoundingClientRect();
  const top0 = letters[0].getBoundingClientRect().top;
  const firstLine = letters.filter(l => Math.abs(l.getBoundingClientRect().top - top0) < 4);
  const last = firstLine[firstLine.length - 1].getBoundingClientRect();
  const cat = el.querySelector('[data-black]'), paw = el.querySelector('[data-paw]');
  const catW = cat.offsetWidth;
  const catX = Math.max(0, Math.min(sr.width - catW - 4, last.right - sr.left - catW * 0.72));
  cat.style.left = catX + 'px';
  paw.style.left = (last.left - sr.left + last.width / 2 - 13) + 'px';
  paw.style.top = (last.top - sr.top - 16) + 'px';
  const settle = () => { line.classList.add('done'); paw.classList.add('on'); };
  const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (playedHome || reduce) { settle(); return; }
  playedHome = true;
  const pr = poster.getBoundingClientRect();
  const zx = pr.left + pr.width * PST.zines[0] / PST.w, zy = pr.top + pr.height * PST.zines[1] / PST.h;
  let endAt = 0;
  letters.forEach((lt, i) => {
    const r = lt.getBoundingClientRect();
    const dx = zx - (r.left + r.width / 2), dy = zy - (r.top + r.height / 2);
    const rot = (hash(i + 'r') % 60) - 30, delay = 120 + i * 55;
    endAt = Math.max(endAt, delay + 760);
    lt.animate([
      { transform: `translate(${dx}px,${dy}px) scale(.15) rotate(${rot}deg)`, opacity: 0 },
      { transform: `translate(${dx * .45}px,${dy * .45 - 70}px) scale(.8) rotate(${rot / 2}deg)`, opacity: 1, offset: .5 },
      { transform: 'none', opacity: 1 },
    ], { duration: 760, delay, easing: 'cubic-bezier(.3,.6,.3,1)', fill: 'backwards' });
  });
  paw.animate([{ transform: 'translateY(-34px) rotate(-18deg)', opacity: 0 }, { transform: 'translateY(4px) rotate(4deg)', opacity: 1, offset: .7 }, { transform: 'none', opacity: 1 }],
    { duration: 420, delay: endAt, easing: 'ease-out', fill: 'backwards' });
  setTimeout(settle, endAt);
}

function blackCat(el) {
  if (!today) return toast('Nothing to read yet');
  const cat = el.querySelector('[data-black]');
  cat.animate([{ transform: 'none' }, { transform: 'translateY(-8px) scale(1.06)' }, { transform: 'none' }], { duration: 360, easing: 'ease-out' });
  const m = h(`<span class="meow">meow</span>`); cat.appendChild(m);
  m.animate([{ transform: 'translate(-50%,6px) scale(.6)', opacity: 0 }, { transform: 'translate(-50%,-6px) scale(1)', opacity: 1, offset: .3 }, { transform: 'translate(-50%,-18px)', opacity: 0 }], { duration: 1100, easing: 'ease-out' }).onfinish = () => m.remove();
  setTimeout(() => speak(speakText(today)), 260);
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
function whiteCat(el) {
  const poster = el.querySelector('[data-poster]'), btn = el.querySelector('[data-white]');
  btn.animate([{ transform: 'none' }, { transform: 'translateY(-6px) rotate(-4deg)' }, { transform: 'none' }], { duration: 380, easing: 'ease-out' });
  poster.querySelectorAll('.memory,.drop').forEach(n => n.remove());
  const sp = oldSpell();
  if (!sp) { toast('Nothing to remember yet'); return; }
  const [a, b] = pairOf(sp); const iss = issueOf(sp);
  let text = sp.type === 'trans' && sp.key ? sp.key : sp.front.split('\n')[0];
  if (text.length > 34) text = text.split(' ').slice(0, 5).join(' ') + '…';
  const bub = h(`<a class="memory" href="#/flip?all=1&from=${sp.id}"><small>Remember ${esc(dayLabel(iss))}?</small>${inked(text, sp.type === 'curse' ? '#1F1D26' : a, sp.type === 'curse' ? a : b)}</a>`);
  poster.appendChild(bub);
  bub.animate([{ transform: 'translateY(10px) scale(.85)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 320, easing: 'cubic-bezier(.2,.8,.2,1)' });
  for (let i = 0; i < 9; i++) {
    const d = h(`<i class="drop" style="left:${10 + Math.random() * 30}%;top:${62 + Math.random() * 6}%;background:${i % 2 ? a : b}"></i>`); poster.appendChild(d);
    d.animate([{ transform: 'translateY(0)', opacity: 1 }, { transform: `translateY(${60 + Math.random() * 50}px)`, opacity: 0 }], { duration: 900 + Math.random() * 500, delay: 120 + i * 70, easing: 'ease-in', fill: 'both' }).onfinish = () => d.remove();
  }
  markSeen(sp);
  setTimeout(() => { if (bub.isConnected) bub.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 400 }).onfinish = () => bub.remove(); }, 6000);
}

function viewEnglish() {
  const c = { trans: 0, curse: 0, incant: 0 }; S.spells.forEach(s => c[s.type]++);
  const partners = [...new Set(S.issues.map(i => i.partner).filter(Boolean))];
  const el = h(`<div class="view">
    ${topBar(`<a class="back" href="#/">← Rack</a>`)}
    <div style="display:flex;justify-content:space-between;align-items:flex-end"><h1 class="title">English<sup>01</sup></h1><img src="img/cat-hat.webp" alt="" style="height:96px;margin-bottom:2px"></div>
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
    return `<div class="card tissue" style="transform:rotate(${tilt}deg)"><span class="tape l"></span><span class="tape r"></span>${sp.star ? '<span class="tape x"></span>' : ''}
      <div class="lab"><span style="color:${a}">TRANSFIGURATION</span><span class="muted">${day}</span></div>
      <div class="big inkwrap">${sentence}</div>
      ${sp.note ? `<div class="note">${esc(sp.note)}</div>` : ''}
      <img class="emb" src="img/zip.webp" alt="">
      ${sp.said ? `<div class="said"><b>YOU SAID</b><s>${esc(sp.said)}</s></div>` : ''}
    </div>`;
  }
  if (sp.type === 'curse') {
    const lines = sp.front.split('\n').filter(Boolean);
    return `<div class="card curse" style="transform:rotate(${tilt}deg)">${sp.star ? '<span class="tape x" style="z-index:5"></span>' : ''}
      <div class="field grain" style="--fa:${FIELDS[hash(sp.id + 'f') % FIELDS.length]}"></div><div class="corner grain"></div>
      <span class="shoe"><img src="img/horseshoe.webp" alt=""><img class="glint" src="img/star-y.webp" alt=""></span>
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
  return `<div class="card tissue incant" style="transform:rotate(${tilt}deg);--ia:${a}"><span class="tape l"></span><span class="tape r"></span>${sp.star ? '<span class="tape x"></span>' : ''}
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
    const gl = node.querySelector('.glint'); if (gl) gl.animate([{ transform: 'scale(0) rotate(0)', opacity: 0 }, { transform: 'scale(1.2) rotate(40deg)', opacity: 1, offset: .5 }, { transform: 'scale(0) rotate(80deg)', opacity: 0 }], { duration: 900, delay: 350, easing: 'ease-out', fill: 'both' });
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
  el.querySelector('[data-star]').onclick = async () => {
    const s = cur(); s.star = !s.star; s.updatedAt = Date.now(); await db.put('spells', s);
    el.querySelector('[data-star]').classList.toggle('on', s.star);
    const c = deckEl.firstElementChild; if (!c) return;
    if (s.star) { const t = h('<span class="tape x" style="z-index:5"></span>'); c.appendChild(t); t.animate([{ transform: 'translate(-50%,-40px) rotate(-30deg)', opacity: 0 }, { transform: 'translate(-50%,0) rotate(-6deg)', opacity: 1 }], { duration: 360, easing: 'cubic-bezier(.2,.8,.2,1)' }); }
    else c.querySelectorAll('.tape.x').forEach(t => t.remove());
  };
  el.querySelector('[data-known]').onclick = async () => {
    const s = cur(); s.known = !s.known; s.updatedAt = Date.now(); await db.put('spells', s);
    el.querySelector('[data-known]').classList.toggle('on', s.known);
    const c = deckEl.firstElementChild;
    if (s.known && c) {
      const base = c.style.transform;
      c.animate([{ transform: base }, { transform: `${base} scale(.42) rotate(-10deg)`, offset: .35 }, { transform: 'translate(70vw,-80vh) scale(.08) rotate(32deg)', opacity: 0 }], { duration: 760, easing: 'cubic-bezier(.4,0,.6,1)', fill: 'forwards' }).onfinish = () => go(1);
    } else toast('Back on the wall');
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
    if (last) { toast(files.length > 1 ? `${files.length} issues delivered` : 'Delivered by Eon'); location.hash = '#/gazette/' + last.id; render(); }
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
      <img src="img/eon.webp" alt="Eon" style="width:104px;margin-bottom:-2px">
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
  if (!g) { reader.innerHTML = `<div class="empty">Save the magazine page from Gemini to Photos,<br>then add it here. Eon will file it.</div>`; return el; }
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
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(r => { swReg = r; r.update().catch(() => {}); }).catch(() => {});
  let reloaded = false; const hadController = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController || reloaded || document.querySelector('.sheet.show,.spread')) return;
    reloaded = true; location.reload();
  });
}

(async function start() {
  try { if (navigator.storage && navigator.storage.persist) await navigator.storage.persist(); } catch (e) {}
  await load(); pickToday(true); render();
})();
