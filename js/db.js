// Local storage in IndexedDB. Nothing leaves the device unless Zoi backs it up.
const NAME = 'zine', VER = 2;
let dbp = null;

function open() {
  if (dbp) return dbp;
  dbp = new Promise((res, rej) => {
    const r = indexedDB.open(NAME, VER);
    r.onupgradeneeded = () => {
      const d = r.result;
      if (!d.objectStoreNames.contains('issues')) d.createObjectStore('issues', { keyPath: 'id' });
      if (!d.objectStoreNames.contains('spells')) { const s = d.createObjectStore('spells', { keyPath: 'id' }); s.createIndex('issue', 'issueId'); }
      if (!d.objectStoreNames.contains('gazette')) d.createObjectStore('gazette', { keyPath: 'id' });
      if (!d.objectStoreNames.contains('meta')) d.createObjectStore('meta', { keyPath: 'k' });
      if (!d.objectStoreNames.contains('muse')) d.createObjectStore('muse', { keyPath: 'id' });   // v2: Coven (Muse cards)
    };
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
  return dbp;
}

function tx(store, mode, fn) {
  return open().then(d => new Promise((res, rej) => {
    const t = d.transaction(store, mode);
    const out = fn(t.objectStore(store));
    t.oncomplete = () => res(out && out.result !== undefined ? out.result : out);
    t.onerror = () => rej(t.error);
  }));
}

export const all = store => tx(store, 'readonly', s => s.getAll());
export const get = (store, id) => tx(store, 'readonly', s => s.get(id));
export const put = (store, v) => tx(store, 'readwrite', s => { s.put(v); });
export const del = (store, id) => tx(store, 'readwrite', s => { s.delete(id); });
export const putMany = (store, arr) => tx(store, 'readwrite', s => { arr.forEach(v => s.put(v)); });
export const delMany = (store, ids) => tx(store, 'readwrite', s => { ids.forEach(id => s.delete(id)); });

export async function meta(k, v) {
  if (v === undefined) { const r = await get('meta', k); return r ? r.v : undefined; }
  return put('meta', { k, v });
}

export function uid(p = '') { return p + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }

const blobToData = b => new Promise(r => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(b); });
const dataToBlob = async d => (await fetch(d)).blob();

export async function backup() {
  const [issues, spells, gaz, mus] = await Promise.all([all('issues'), all('spells'), all('gazette'), all('muse')]);
  const gazette = [];
  for (const g of gaz) gazette.push({ ...g, blob: undefined, data: await blobToData(g.blob) });
  const muse = [];
  for (const m of mus) muse.push({ ...m, pics: await Promise.all((m.pics || []).map(blobToData)) });
  return { app: 'zine', v: 2, at: new Date().toISOString(), issues, spells, gazette, muse };
}

// Merge only: adds what is missing, keeps the newer copy of what exists, deletes nothing.
export async function restore(json) {
  if (!json || json.app !== 'zine') throw new Error('Not a Zine backup');
  const newer = (a, b) => !a || (b.updatedAt || b.createdAt || 0) >= (a.updatedAt || a.createdAt || 0);
  let n = 0;
  for (const store of ['issues', 'spells']) {
    for (const v of json[store] || []) { const cur = await get(store, v.id); if (newer(cur, v)) { await put(store, v); n++; } }
  }
  for (const g of json.gazette || []) {
    if (await get('gazette', g.id)) continue;
    const { data, ...rest } = g; await put('gazette', { ...rest, blob: await dataToBlob(data) }); n++;
  }
  for (const m of json.muse || []) {
    const cur = await get('muse', m.id); if (!newer(cur, m)) continue;
    await put('muse', { ...m, pics: await Promise.all((m.pics || []).map(dataToBlob)) }); n++;
  }
  return n;
}
