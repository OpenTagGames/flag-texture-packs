/* "My packs": reads pictures, folders and zip files, and keeps packs in this browser. Nothing is sent anywhere. */
const PADS = ['speedpad', 'speedpadred', 'speedpadblue', 'portal', 'portalred', 'portalblue'];
export const NINE = ['tiles', ...PADS, 'splats', 'gravitywell'];
const SIZE = { tiles: [(w, h) => w === 640 && h === 440, '640 by 440'], splats: [(w, h) => h === 240 && w >= 120 && w % 120 === 0, '240 high and 120, 240, 360 or more wide'], gravitywell: [(w, h) => w === 40 && h === 40, '40 by 40'] };
for (const f of PADS) SIZE[f] = [(w, h) => h === 40 && w >= 80 && w % 40 === 0, '40 high and 80, 120, 160 or more wide'];
/* '' when the size is right, else the end of a sentence */
export const wrongSize = (file, w, h) => (SIZE[file][0](w, h) ? '' : `is ${w} by ${h} pixels, but ${file} must be ${SIZE[file][1]}`);
const PICTURE = /\.(png|webp|gif|jpe?g|bmp|avif)$/i, OTHER = { tile: 'tiles', splat: 'splats', gravwell: 'gravitywell' }, MOST = 20e6;
/* which of the nine a file is: any case, with or without spaces and lines, also "tiles (1).png" */
export function fileOf(path) {
  const name = path.split('/').pop(); if (!PICTURE.test(name)) return '';
  const word = name.replace(PICTURE, '').replace(/\s*\(\d+\)$/, '').toLowerCase().replace(/[^a-z0-9]/g, ''), file = OTHER[word] ?? word; return NINE.includes(file) ? file : '';
}
export const cleanName = (v, many = 40) => String(v ?? '').replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, many).trim();
export const fileName = (name) => name.replace(/[\\/:*?"<>|]/g, '-').replace(/^\.+|[. ]+$/g, '') || 'pack';
/* a name nobody on the shelf has: "Reef", "Reef 2", "Reef 3" */
export function freeName(name, taken) {
  const has = new Set(taken.map((t) => t.toLowerCase())); if (!has.has(name.toLowerCase())) return name;
  const stem = name.replace(/ \d+$/, '').slice(0, 36); let n = 2; while (has.has(`${stem} ${n}`.toLowerCase())) n++; return `${stem} ${n}`;
}
export const cleanAddress = (v, mark = false) => { const t = String(v ?? '').trim(); if (t.length > 250 || /[\s"'<>\\`]/.test(t) || (!mark && t.includes('#'))) return ''; try { return new URL(t).protocol === 'https:' ? t : ''; } catch { return ''; } };

/* ---------- zip files ---------- */
async function inflate(data) {
  const read = new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader(), parts = []; let size = 0;
  for (;;) { const { done, value } = await read.read(); if (done) break; size += value.length; if (size > MOST) { await read.cancel(); throw new Error('too large'); } parts.push(value); }
  const out = new Uint8Array(size); let at = 0; for (const p of parts) { out.set(p, at); at += p.length; } return out;
}
export function unzip(all) {
  const v = new DataView(all.buffer, all.byteOffset, all.byteLength); let end = all.length - 22;
  while (end >= 0 && end > all.length - 65600 && v.getUint32(end, true) !== 0x06054b50) end--;
  if (end < 0 || v.getUint32(end, true) !== 0x06054b50) throw new Error('no zip');
  const files = []; let at = v.getUint32(end + 16, true);
  for (let n = Math.min(5000, v.getUint16(end + 10, true)); n > 0; n--) {
    if (v.getUint32(at, true) !== 0x02014b50) throw new Error('broken');
    const flags = v.getUint16(at + 8, true), how = v.getUint16(at + 10, true), size = v.getUint32(at + 20, true), long = v.getUint16(at + 28, true), from = v.getUint32(at + 42, true);
    const path = new TextDecoder().decode(all.subarray(at + 46, at + 46 + long)).replace(/\\/g, '/'); at += 46 + long + v.getUint16(at + 30, true) + v.getUint16(at + 32, true);
    if (path.endsWith('/')) continue;
    files.push({ path, bytes: async () => { const start = from + 30 + v.getUint16(from + 26, true) + v.getUint16(from + 28, true), data = all.subarray(start, start + size); if (flags & 1 || (how !== 0 && how !== 8)) throw new Error('locked'); return how ? inflate(data) : data.slice(); } });
  }
  return files;
}

/* ---------- from files to packs ---------- */
/* all files behind a drop, folders too */
export async function dropped(data) {
  const entries = [...data.items].filter((i) => i.kind === 'file').map((i) => i.webkitGetAsEntry?.() ?? i.getAsFile()), out = [];
  async function walk(e, deep = 0) {
    if (!e || out.length > 5000 || deep > 6) return;
    if (e instanceof File) { out.push({ path: e.name, file: e }); return; }
    if (e.isFile) { out.push({ path: e.fullPath.replace(/^\//, ''), file: await new Promise((ok, no) => e.file(ok, no)) }); return; }
    const r = e.createReader(); for (;;) { const some = await new Promise((ok, no) => r.readEntries(ok, no)); if (!some.length) break; for (const s of some) await walk(s, deep + 1); }
  }
  for (const e of entries) await walk(e); return out;
}
export const chosen = (files) => [...files].map((file) => ({ path: file.webkitRelativePath || file.name, file }));
const hidden = (path) => path.split('/').some((p) => p === '__MACOSX' || p[0] === '.');
/* a picture as PNG: the same bytes when it is one already */
async function asPng(bytes, bitmap) {
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return bytes;
  const c = Object.assign(document.createElement('canvas'), { width: bitmap.width, height: bitmap.height }); c.getContext('2d').drawImage(bitmap, 0, 0);
  return new Uint8Array(await (await new Promise((ok) => c.toBlob(ok, 'image/png'))).arrayBuffer());
}
/* list: [{ path, file }]. Gives packs, one for each folder with pictures in it, and one sentence for each file that could not be taken */
export async function readPacks(list) {
  const said = [], groups = new Map(), all = [];
  for (const { path, file } of list) {
    if (hidden(path)) continue;
    if (!/\.zip$/i.test(path) && !/zip/.test(file.type)) { all.push({ path, loose: !path.includes('/'), bytes: async () => { if (file.size > MOST) throw new Error('too large'); return new Uint8Array(await file.arrayBuffer()); } }); continue; }
    try { if (file.size > 300e6) throw new Error('too large'); const name = path.split('/').pop().replace(/\.zip$/i, ''); for (const f of unzip(new Uint8Array(await file.arrayBuffer()))) if (!hidden(f.path)) all.push({ ...f, path: `${path}/${f.path}`, zip: name }); }
    catch { said.push(`${path} could not be opened as a zip file.`); }
  }
  for (const f of all) {
    const file = fileOf(f.path), about = /(^|\/)pack\.json$/i.test(f.path);
    if (!file && !about) { if (f.loose) said.push(`${f.path} is none of the nine pictures, so it was left out.`); continue; }
    const dir = f.path.includes('/') ? f.path.slice(0, f.path.lastIndexOf('/')) : ''; if (!groups.has(dir)) groups.set(dir, { name: dir.split('/').pop().replace(/\.zip$/i, ''), maker: '', from: {}, at: {}, pictures: {} });
    const pack = groups.get(dir), short = f.path.split('/').slice(f.zip ? 1 : 0).join('/'); let bytes;
    try { bytes = await f.bytes(); } catch (e) { said.push(`${short} ${e.message === 'too large' ? 'is too large' : 'could not be read'}, so it was left out.`); continue; }
    if (about) { try { pack.about = JSON.parse(new TextDecoder().decode(bytes)); } catch { said.push(`${short} is broken, so the name in it was not taken.`); } continue; }
    if (pack.pictures[file]) { said.push(`${short} is a second picture for ${file}, so it was left out.`); continue; }
    let bitmap; try { bitmap = await createImageBitmap(new Blob([bytes])); } catch { said.push(`${short} is not a picture, so it was left out.`); continue; }
    const wrong = wrongSize(file, bitmap.width, bitmap.height); if (wrong) said.push(`${short} ${wrong}, so it was left out.`); else pack.pictures[file] = await asPng(bytes, bitmap);
    bitmap.close();
  }
  const packs = [...groups.values()].filter((p) => Object.keys(p.pictures).length);
  for (const p of packs) {
    const a = p.about && typeof p.about === 'object' ? p.about : {}; delete p.about; p.name = cleanName(a.name) || cleanName(p.name) || 'My pack'; p.maker = cleanName(a.maker);
    for (const [k, o] of Object.entries(a.from ?? {})) if (/^[a-z]{3,10}$/.test(k) && o && cleanName(o.name)) p.from[k] = { name: cleanName(o.name, 80), maker: cleanName(o.maker), link: cleanAddress(o.link, true) };
    /* an address only counts while the picture is still the one it was given for */
    for (const f of NINE) { const w = a.addresses?.[f]; if (p.pictures[f] && w && cleanAddress(w.address) && w.sum === sum(p.pictures[f])) p.at[f] = cleanAddress(w.address); }
  }
  if (!packs.length && !said.length) said.push(`There is no picture of a pack in there. The files are called ${NINE.slice(0, -1).join(', ')} and ${NINE.at(-1)}.`);
  return { packs, said };
}
export function sum(bytes) { let a = 0x811c9dc5; for (const b of bytes) a = Math.imul(a ^ b, 0x01000193) >>> 0; return `${a.toString(16)}-${bytes.length}`; }

/* ---------- kept in this browser ---------- */
const wait = (q) => new Promise((ok, no) => { q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); });
let base = null;
const db = () => (base ??= new Promise((ok, no) => { const q = indexedDB.open('flag-packs', 1); q.onupgradeneeded = () => q.result.createObjectStore('packs', { keyPath: 'id' }); q.onsuccess = () => ok(q.result); q.onerror = q.onblocked = () => no(q.error); }));
export async function kept() { return (await wait((await db()).transaction('packs').objectStore('packs').getAll())).sort((a, b) => a.made - b.made); }
const change = async (work) => { const t = (await db()).transaction('packs', 'readwrite'); work(t.objectStore('packs')); await new Promise((ok, no) => { t.oncomplete = ok; t.onabort = t.onerror = () => no(t.error); }); };
export const keep = ({ id, name, maker, from, at, made, pictures }) => change((s) => s.put({ id, name, maker, from, at, made, pictures }));
export const forget = (id) => change((s) => s.delete(id));
