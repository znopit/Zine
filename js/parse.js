// Reads a Gemini "Day N Wrap Up" summary into one issue and its spells.
const Q = /[“"「]([^”"」]+)[”"」]/;
const EN_RUN = /[A-Za-z][A-Za-z'’\-]*(?:[ ][A-Za-z'’\-]+)*/g;

function englishRuns(s) { return (s.match(EN_RUN) || []).map(x => x.trim()).filter(Boolean); }
function words(s) { return s.split(/\s+/).filter(Boolean).length; }
function clean(s) { return s.replace(/\s+/g, ' ').trim(); }
function stripParens(s) { return s.replace(/^[（(]\s*/, '').replace(/\s*[）)]\s*[。.]?$/, '').trim(); }

function splitBullets(block) {
  const out = []; let cur = null;
  for (const raw of block.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    if (/^[•·\-\*●▪]\s*/.test(line)) { if (cur) out.push(cur); cur = line.replace(/^[•·\-\*●▪]\s*/, ''); }
    else if (cur !== null) cur += '\n' + line;
  }
  if (cur) out.push(cur);
  return out;
}

function findSections(text) {
  const heads = [
    { key: 'trans', re: /^\s*\d*[.、)]?\s*Expression\s*Upgrade.*$/im },
    { key: 'curse', re: /^\s*\d*[.、)]?\s*Grammar\s*Drift.*$/im },
    { key: 'incant', re: /^\s*\d*[.、)]?\s*Decode.*$/im },
  ];
  const found = heads.map(h => { const m = text.match(h.re); return m ? { key: h.key, idx: m.index, head: m[0], end: m.index + m[0].length } : null; }).filter(Boolean).sort((a, b) => a.idx - b.idx);
  const res = {};
  found.forEach((f, i) => { res[f.key] = { head: f.head, body: text.slice(f.end, i + 1 < found.length ? found[i + 1].idx : text.length) }; });
  return res;
}

function parseTrans(b) {
  const m1 = b.match(/原句[:：]\s*(.*)/); const m2 = b.match(/(?:升级|Upgrade)[:：]\s*([\s\S]*)/i);
  if (!m2) return null;
  const said = m1 ? ((m1[1].match(Q) || [])[1] || m1[1]).trim() : '';
  const upLine = m2[1];
  const qm = upLine.match(Q);
  const front = clean(qm ? qm[1] : upLine.split(/[（(]/)[0]);
  let note = qm ? upLine.slice(upLine.indexOf(qm[0]) + qm[0].length) : (upLine.match(/[（(][\s\S]*$/) || [''])[0];
  note = stripParens(clean(note));
  let key = '';
  const lowF = front.toLowerCase();
  for (const r of englishRuns(note)) if (r.length > key.length && words(r) >= 1 && r.length > 3 && lowF.includes(r.toLowerCase())) key = r;
  if (key) { const i = lowF.indexOf(key.toLowerCase()); key = front.slice(i, i + key.length); }
  return { type: 'trans', front, key, note, said };
}

function parseCurse(b) {
  const t = clean(b);
  const ci = t.search(/[:：]/);
  const rule = ci > 0 ? t.slice(0, ci) : '';
  const body = ci > 0 ? t.slice(ci + 1).trim() : t;
  const rights = [], wrongs = [];
  const add = (arr, s) => { s = s.replace(/[。.,，]+$/, '').trim(); if (s && !arr.some(x => x.toLowerCase() === s.toLowerCase())) arr.push(s); };
  for (const g of body.matchAll(/[（(]([^）)]*)[）)]/g)) {
    const inner = g[1];
    if (!/[A-Za-z]/.test(inner)) continue;
    if (/^\s*(以及|还有|比如|例如|像)/.test(inner)) continue;
    for (const part of inner.split(/\s*\/\s*|、/)) { const r = englishRuns(part); if (r.length) add(rights, r.join(' ')); }
  }
  for (const m of body.matchAll(/(?:拆开说|应说|改成|改为|应为|要说)\s*([A-Za-z][A-Za-z'’ ]+)/g)) add(rights, m[1]);
  const lw = s => s.toLowerCase().split(/\s+/);
  const isRight = s => rights.some(r => { const R = r.toLowerCase(); return R.includes(s.toLowerCase()) || lw(s).every(w => lw(r).includes(w)); });
  for (const r of englishRuns(body)) if (words(r) >= 2 && !isRight(r)) add(wrongs, r);
  return { type: 'curse', front: rights.join('\n') || rule, rule, note: body, said: wrongs.join(' · ') };
}

function parseIncant(b, partner) {
  const t = clean(b);
  const m = t.match(/^(.+?)[:：]\s*(.+)$/);
  if (!m) return [];
  const phrases = m[1].split(/\s+\/\s+/).map(s => s.trim()).filter(Boolean);
  let means = m[2].replace(/[。]$/, '');
  const meanParts = means.split(/\s+\/\s+/);
  return phrases.map((p, i) => ({ type: 'incant', front: p, meaning: phrases.length === meanParts.length ? meanParts[i].trim() : means.trim(), partner }));
}

export function parseSummary(text, now = new Date()) {
  const dayM = text.match(/Day\s*(\d+)/i);
  const dateM = text.match(/[（(]\s*(\d{1,2})\s*[\/.月-]\s*(\d{1,2})\s*日?\s*[)）]/);
  let date = null;
  if (dateM) {
    let y = now.getFullYear(); const mo = +dateM[1], d = +dateM[2];
    if (mo > now.getMonth() + 2) y -= 1;
    date = `${y}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  } else {
    date = now.toISOString().slice(0, 10);
  }
  const secs = findSections(text);
  const partner = secs.incant ? ((secs.incant.head.match(/Decode\s+([A-Z][A-Za-z]+)/) || [])[1] || '') : '';
  const spells = [];
  if (secs.trans) for (const b of splitBullets(secs.trans.body)) { const s = parseTrans(b); if (s) spells.push(s); }
  if (secs.curse) for (const b of splitBullets(secs.curse.body)) spells.push(parseCurse(b));
  if (secs.incant) for (const b of splitBullets(secs.incant.body)) spells.push(...parseIncant(b, partner));
  return { day: dayM ? +dayM[1] : null, date, partner, spells };
}
