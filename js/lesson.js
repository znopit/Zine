// Hexwork: read a lesson Eon wrote as one HTML page. Works with the agreed format
// (<script type="application/json" id="hexwork"> + <svg id="cover">) and, as a fallback, with any older lesson.
// several lessons can be pasted at once, one page after another
export function readLessons(text) {
  const parts = (text || '').split(/(?=<!doctype html)/i);
  return (parts.length > 2 ? parts : [text]).map(readLesson).filter(Boolean);
}
export function readLesson(text) {
  let t = (text || '').replace(/^\s*```[a-z]*\s*$/gim, '').trim();
  const a = t.search(/<!doctype html|<html[\s>]/i);
  if (a > 0) t = t.slice(a);
  const z = t.toLowerCase().lastIndexOf('</html>');
  const cut = a >= 0 && z < 0;                                  // the end is missing: probably copied only in part
  if (z > 0) t = t.slice(0, z + 7);
  if (a < 0 && !(t[0] === '<' && t.length > 400 && /<(svg|section|main|div|style)[\s>]/i.test(t))) return null;
  const doc = new DOMParser().parseFromString(t, 'text/html');
  let m = {};
  try { const s = doc.querySelector('script#hexwork'); if (s) m = JSON.parse(s.textContent); } catch (e) {}
  const clean = s => String(s || '').replace(/\s+/g, ' ').trim();
  const h1 = doc.querySelector('h1');
  const title = clean(m.title) || clean(h1 && h1.textContent) || clean(doc.title) || 'Untitled lesson';
  const head = doc.title + ' ' + (doc.body ? doc.body.textContent.slice(0, 600) : '');
  const guess = head.match(/ZOI\s+([^·|\n]{3,28}?)\s*[·|]\s*ISSUE/i);     // older lessons: "ZOI COLLAGE LAB · ISSUE 01"
  const topic = clean(m.topic) || (guess ? clean(guess[1]).toLowerCase().replace(/(^|\s)\S/g, c => c.toUpperCase()) : '');
  const issue = (doc.title + ' ' + (doc.body ? doc.body.textContent.slice(0, 600) : '')).match(/ISSUE\s*0*(\d+)/i);
  let points = (Array.isArray(m.points) ? m.points : []).map(p => typeof p === 'string'
    ? { t: clean(p.split('|')[0]), d: clean(p.split('|').slice(1).join('|')) } : { t: clean(p.t), d: clean(p.d) });
  if (!points.length) points = [...doc.querySelectorAll('h3')].map(x => ({ t: clean(x.textContent).replace(/^0?\d+\s*[./、·]?\s*/, ''), d: clean((x.nextElementSibling && x.nextElementSibling.tagName === 'P') ? x.nextElementSibling.textContent : '') }));
  points = points.filter(p => p.t).slice(0, 3);
  return { title, no: +m.no || (issue ? +issue[1] : null), date: /^\d{4}-\d\d-\d\d$/.test(m.date || '') ? m.date : '', theme: clean(m.theme), topic, points, cover: coverOf(doc), html: t, cut };
}
// the cover: the marked picture, or the first real drawing on the page, cut out so that it stands alone
function coverOf(doc) {
  const box = s => (s.getAttribute('viewBox') || '').trim().split(/[\s,]+/).map(Number);
  const pics = [...doc.querySelectorAll('svg[viewBox]')];
  const src = doc.querySelector('svg#cover[viewBox]') || pics.find(s => box(s)[2] >= 150 && s.querySelectorAll('*').length > 8);
  if (!src) return '';
  const svg = src.cloneNode(true), [, , w, hh] = box(svg);
  svg.querySelectorAll('script,foreignObject').forEach(n => n.remove());
  svg.removeAttribute('class'); svg.removeAttribute('style');
  svg.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); svg.setAttribute('width', w); svg.setAttribute('height', hh);
  const st = document.createElementNS('http://www.w3.org/2000/svg', 'style');
  st.textContent = [...doc.querySelectorAll('style')].map(s => s.textContent).join('\n') + '\n*{animation:none!important;transition:none!important}';
  svg.prepend(st);
  return new XMLSerializer().serializeToString(svg);
}
// The page as it is run: in a sealed frame that can't reach Zine's own data. Lessons that get their layout from the
// Tailwind script report it back once, so that the next time they also open without a connection.
export function runnable(l) {
  let x = l.html;
  if (l.css) x = put(x, /<\/head>/i, `<style>${l.css.replace(/<\/style/gi, '')}</style>`);
  if (!l.css && /cdn\.tailwindcss\.com|@tailwindcss\/browser/i.test(x)) x = put(x, /<\/body>/i, `<script>(function(){var n=0,t=setInterval(function(){n++;
    var own=[].slice.call(document.querySelectorAll('style')).map(function(s){return s.textContent}).filter(function(c){return /tailwindcss v|--tw-/.test(c)}).join('\\n');
    if(own){clearInterval(t);parent.postMessage({hexcss:own},'*')}else if(n>40)clearInterval(t)},500)})()<\/script>`);
  return x;
}
const put = (x, before, add) => before.test(x) ? x.replace(before, m => add + m) : x + add;
