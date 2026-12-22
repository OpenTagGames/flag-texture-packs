/* The gallery and the mixer. It builds itself from packs.json (our own packs) and theirs.json (packs by other makers, whose pictures
   load from their public repository): a new pack there is a new card here. */
import { Field, FILES, layer, pieceAt } from './field.js';
import { PARTS, IN_TILES, THEIRS, pictureAt, mixText, readMix, layTiles, getPicture, surpriseMix, rgb, bright } from './mix.js';
import { recolor, zip } from './paint.js';
import { NINE, cleanName, cleanAddress, fileName, fileOf, freeName, wrongSize, dropped, chosen as chosenFiles, readPacks, sum, kept as keptPacks, keep as keepPack, forget } from './shelf.js';
const $ = (id) => document.getElementById(id), HERE = location.href.split(/[?#]/)[0].replace(/[^/]*$/, '');
const add = (to, tag, more = {}) => to.appendChild(Object.assign(document.createElement(tag), more));
const [{ packs: ours }, { packs: theirs }, maps, colors, scene, { categories }] = await Promise.all(['packs.json', 'theirs.json', 'maps.json', 'colors.json', 'scene.json', 'categories.json'].map((f) => fetch(f).then((r) => r.json())));
const REPO = THEIRS.replace('raw.githubusercontent.com', 'github.com').replace(/([0-9a-f]{40})\/$/, 'tree/$1/');
for (const p of ours) { p.row = ours.indexOf(p); p.maker = p.by ?? 'Flag texture packs'; p.tones = colors[p.id]; }
for (const p of theirs) p.link = REPO + p.id.slice(1);
/* one of ours, then packs by others, so that both are seen at once */
let packs = []; for (let i = 0; i < Math.max(ours.length, theirs.length); i++) packs.push(...ours.slice(i, i + 1), ...theirs.slice(i, i + 1));
const byId = new Map(packs.map((p) => [p.id, p])), MINE = 'mine', DRAFT = 'draft'; /* the pack painted on this page, and the one just uploaded */
let own = null, draft = null;
const isLoose = (ids) => ids.includes(MINE) || ids.includes(DRAFT); /* not saved yet */
/* "My packs": your own, kept in this browser. They stand before all others */
let shelf = [], lasting = true; const isMine = (id) => !!byId.get(id)?.mine;
function shelve(p, at = 0) { Object.assign(p, { mine: true, tags: [], in: ['my'] }); shelf.splice(at, 0, p); byId.set(p.id, p); packs = [...shelf, ...packs.filter((q) => !q.mine)]; }
try { for (const p of await keptPacks()) shelve(p); } catch { lasting = false; }
/* favorites: packs and saved mixes, in this browser only */
const SHELF = 'flag-packs-favorites', liked = { packs: new Set(), mixes: [], sent: false };
try { const k = JSON.parse(localStorage.getItem(SHELF)) ?? {}; liked.sent = !!k.sent; for (const id of k.packs ?? []) if (byId.has(id)) liked.packs.add(id); for (const m of k.mixes ?? []) if (readMix(m)?.every((id) => byId.has(id))) liked.mixes.push(m); } catch { /* nothing kept */ }
function keepLiked(send = true) { const all = { packs: [...liked.packs], mixes: liked.mixes }; if (send && script.version) { liked.sent = true; ask('liked', JSON.stringify(all)); } try { localStorage.setItem(SHELF, JSON.stringify({ ...all, sent: liked.sent })); } catch { /* it lasts until the page is closed */ } }
const isLiked = (text) => liked.packs.has(text) || liked.mixes.includes(text);
function like(text) {
  if (text.includes('.')) { const at = liked.mixes.indexOf(text); if (at < 0) liked.mixes.unshift(text); else liked.mixes.splice(at, 1); } else if (!liked.packs.delete(text)) liked.packs.add(text);
  keepLiked();
  stars(); savedMixes(); sift();
}
function star(b, text, name) { const on = isLiked(text); b.textContent = on ? '\u2605' : '\u2606'; b.className = 'star'; b.setAttribute('aria-pressed', String(on)); b.title = on ? 'Take it out of your favorites' : 'Add it to your favorites'; b.setAttribute('aria-label', `${b.title}: ${name}`); }
function stars() { for (const [id, c] of cards) if (!isMine(id)) star(c.querySelector('.star'), id, byId.get(id).name); star($('like'), mixText(look), $('name').textContent); $('like').hidden = isLoose(look) || (!mixed() && isMine(look[0])); $('only').hidden = liked.packs.size < 2; if (liked.packs.size < 2) $('only-liked').checked = false; }
const nameOf = (id) => (id === MINE ? 'Your colors' : id === DRAFT ? 'Your upload' : byId.get(id).name);

/* ---------- pictures: each is loaded once; a pack that cannot be loaded is taken off the page ---------- */
const loaded = new Map(), drawn = new WeakMap();
function picture(id, file) {
  if (id === MINE) return Promise.resolve(own[file]);
  if (id === DRAFT && !draft.pictures[file]) return picture(draft.fill, file);
  const bytes = id === DRAFT ? draft.pictures[file] : byId.get(id)?.pictures?.[file];
  if (bytes) { if (!drawn.has(bytes)) drawn.set(bytes, createImageBitmap(new Blob([bytes]))); return drawn.get(bytes); }
  const at = pictureAt('', id, file);
  if (!loaded.has(at)) loaded.set(at, getPicture(at).catch((e) => { loaded.delete(at); drop(id); throw e; }));
  return loaded.get(at);
}
const all = async (names, get) => Object.fromEntries(await Promise.all(names.map(async (f) => [f, await get(f)])));
/* the nine pictures of a mix */
const kept = { key: '', tiles: null };
async function sheets(ids) {
  const parts = ids.slice(0, IN_TILES), key = parts.join('.');
  const out = await all(FILES.slice(1), (f) => picture(ids[PARTS.findIndex((p) => p.files?.includes(f))], f));
  if (parts.every((id) => id === parts[0])) out.tiles = await picture(parts[0], 'tiles');
  else {
    if (kept.key !== key || isLoose(parts)) { const from = await Promise.all(parts.map((id) => picture(id, 'tiles'))); kept.tiles = layTiles(from); kept.key = key; }
    out.tiles = kept.tiles;
  }
  return out;
}
const same = (id) => PARTS.map(() => id), START = byId.has('waffle') ? 'waffle' : ours[0].id;
function fromLink() {
  const text = location.hash.replace(/^#(mix=)?/, ''); if (!text || text === 'paint') return same(START);
  const ids = readMix(text); return ids?.every((id) => byId.has(id)) ? ids : same(START);
}
let open_ = -1, thumbs = new Map(), look = fromLink(), map = 0, field = null, asked = 0, past = [];

/* ---------- the field on top ---------- */
const canvas = $('field'), g = canvas.getContext('2d'), calm = matchMedia('(prefers-reduced-motion: reduce)');
/* zoom: 1 shows about 32 by 20 tiles, as in a game; 'all' is the whole map. Kept in this browser */
const ZOOM = 'flag-packs-zoom', kept_ = (() => { try { return localStorage.getItem(ZOOM); } catch { return null; } })();
let zoom = kept_ === 'all' ? 'all' : Math.min(20, Math.max(0.05, Number(kept_) || 1)), base = 40, fit = 10, closest = 100, goal = 40, offset = 0, focus = null;
let W = 0, H = 0, S = 40, whole = false, cx = 0, cy = 0, before = 0, seen = true, over = null;
function size(jump) {
  const d = Math.min(2, devicePixelRatio || 1), w = Math.round(canvas.clientWidth * d), h = Math.round(canvas.clientHeight * d);
  if (w !== W || h !== H) { W = canvas.width = w; H = canvas.height = h; }
  if (!field) return;
  /* the view lies between the title and the buttons */
  const top = 12 * d, bottom = Math.min(H * 0.55, ($('panel').offsetHeight + 20) * d), hold = (v) => Math.max(fit, Math.min(closest, v));
  fit = Math.min((W - 32 * d) / field.w, (H - top - bottom) / field.h); base = Math.sqrt((W * H) / 640); closest = Math.max(fit, Math.min(W, H) / 6);
  goal = zoom === 'all' ? fit : hold(base * zoom); if (focus) goal = Math.max(goal, hold(base * 1.5)); whole = !focus && goal <= fit * 1.03; if (whole) goal = fit; offset = (bottom - top) / 2;
  $('nearer').disabled = goal >= closest * 0.99; $('farther').disabled = whole;
  frame(before, true, jump === true);
}
function zoomTo(z) { zoom = z * base <= fit * 1.03 ? 'all' : Math.min(z, closest / base); try { localStorage.setItem(ZOOM, String(zoom)); } catch { /* only for this visit */ } size(); }
const zoomBy = (k) => zoomTo((goal / base) * k);
new ResizeObserver(() => size()).observe(canvas); new ResizeObserver(() => size()).observe($('panel'));
new IntersectionObserver(([e]) => { seen = e.isIntersecting; }).observe(canvas);
/* the camera follows the ball and shows no more than needed of what lies outside the map */
const keep = (at, all, view) => (all <= view ? all / 2 : Math.max(view / 2, Math.min(all - view / 2, at)));
function frame(t, still = false, jump = false) {
  const dt = Math.min(0.05, (t - before) / 1000 || 0); before = t;
  if (!still) for (let left = calm.matches && field.self ? 0 : dt; left > 0; left -= 1 / 120) field.step(Math.min(left, 1 / 120));
  const k = jump || (calm.matches && !still) ? 1 : still ? 0 : 1 - Math.exp(-dt * 6); S += (goal - S) * k; if (Math.abs(S - goal) < goal * 0.002) S = goal;
  const down = offset / S, at = focus ?? field.ball, x = whole ? field.w / 2 : focus ? at.x : keep(at.x, field.w, W / S), y = (whole ? field.h / 2 : at.y) + down;
  cx += (x - cx) * k; cy += (y - cy) * k; if ((whole || focus) && Math.hypot(x - cx, y - cy) < 0.01) { cx = x; cy = y; }
  const wide = Math.ceil(Math.max(W, field.w * S)), high = Math.ceil(field.h * S + H); field.reach = S === goal && !whole && !focus && wide * high < 1.4e7 ? [wide, high, field.w / 2, field.h / 2 + down] : null;
  field.paint(g, W, H, S, cx, cy);
  if (over) mark();
}
/* a line round the piece under the mouse, and its name above it */
function mark() {
  const p = pieceAt(field, cx + (over.x - W / 2) / S, cy + (over.y - H / 2) / S), x = W / 2 + (p.x - cx) * S, y = H / 2 + (p.y - cy) * S, d = W / canvas.clientWidth;
  g.setTransform(1, 0, 0, 1, 0, 0); g.lineWidth = 5 * d; g.strokeStyle = '#0e1114'; g.beginPath(); g.roundRect(x, y, S, S, 6 * d); g.stroke(); g.lineWidth = 2.5 * d; g.strokeStyle = '#fff'; g.stroke();
  const tip = $('tip'); tip.hidden = false; tip.textContent = `Swap: ${PARTS.find((q) => q.k === p.k).name.toLowerCase()}`; tip.style.left = `${Math.max(70, Math.min(canvas.clientWidth - 70, (x + S / 2) / d))}px`; tip.style.top = `${Math.max(32, y / d - 8)}px`;
}
function loop(t) { if (seen && field && !document.hidden) frame(t); else before = t; requestAnimationFrame(loop); }

const known = (ids) => ids.map((id) => (id === MINE ? own && MINE : id === DRAFT ? draft && DRAFT : byId.has(id) && id) || START);
/* shows a mix. back: this is Undo, so nothing is added to the list for it */
async function wear(ids, { back = false, newMap = false, start = false } = {}) {
  const n = ++asked, was = look; let s;
  try { s = await sheets(ids); } catch { if (n !== asked) return; if (start) return wear(same(START), { start }); $('mix-said').textContent = $('about').textContent = 'A picture of that pack could not be loaded, so the pack was taken off this page.'; return; }
  if (n !== asked) return;
  if (!back && !start && !newMap && ids.join() !== was.join()) { past.push(was); if (past.length > 100) past.shift(); }
  look = ids;
  if (!field || newMap) { field = new Field(maps[map], s); cx = field.ball.x; cy = field.ball.y; size(true); } else field.wear(s);
  tell(s); if (!start) history.replaceState(null, '', isLoose(look) ? location.pathname : mixed() ? `#mix=${mixText(look)}` : `#${look[0]}`);
  document.body.dataset.ready = mixText(look);
}
const mixed = () => look.some((id) => id !== look[0]), tilesMixed = (ids) => ids.slice(0, IN_TILES).some((id) => id !== ids[0]);
const by = (p) => (p.link ? `${p.name} by ${p.maker}` : p.name);
/* the words and small pictures that say what is on */
function tell(s) {
  const one = !mixed(), p = byId.get(look[0]), from = [...new Set(look)];
  $('name').textContent = one ? nameOf(look[0]) : 'Your mix';
  $('about').textContent = !one ? `From ${from.length} packs: ${from.map(nameOf).join(', ')}.` : !p ? (look[0] === DRAFT ? 'Not saved yet.' : 'Your own colors.') : p.mine ? (p.maker ? `One of your packs, by ${p.maker}.` : 'One of your packs.') : p.link ? `By ${p.maker}.` : p.about;
  $('wear').hidden = isLoose(look); $('save-my').hidden = look.includes(DRAFT) || (one && isMine(look[0])); $('export').hidden = look.includes(DRAFT); $('undo').disabled = !past.length;
  $('mix-name').textContent = one ? nameOf(look[0]) : 'What is in your mix'; $('mix-about').textContent = one ? 'All pieces are from one pack. Press a piece on the field above to take it from another.' : '';
  $('mix-said').textContent = ''; stars(); setup(); needs();
  const wall = byId.get(look[0]); $('mix-tiles').hidden = !tilesMixed(look) || !wall; if (wall) $('mix-tiles').textContent = `The tiles of this mix come from several packs, but the game takes one picture for all of them, so it shows the tiles of ${wall.name}. To have them all, press Save to My packs and give the tiles picture a web address.`;
  $('parts').replaceChildren(...(one ? [] : from).map((id) => {
    const li = document.createElement('li'), o = byId.get(id); li.append(nameOf(id));
    if (o?.link && !o.mine) { li.append(' by '); add(li, 'a', { href: o.link, target: '_blank', rel: 'noopener', textContent: o.maker }); }
    add(li, 'span', { textContent: PARTS.filter((q, i) => look[i] === id).map((q, i) => (i ? q.name.toLowerCase() : q.name)).join(', ') }); return li;
  }));
  PARTS.forEach((q, i) => small(chips[i].firstChild, i, s, s));
  for (const [id, c] of cards) c.classList.toggle('on', one && id === look[0]);
  if (open_ >= 0) press();
}

/* ---------- one piece as a small picture ---------- */
const CORNER = { rows: ['...', '3#1', '###'], gates: {} };
const SPOT = { floor: [520, 160], team: [560, 160], gates: [560, 120], button: [520, 240], bomb: [480, 40], spike: [480, 0], power: [480, 160], flags: [560, 40], balls: [560, 0] };
/* s: the pictures the piece comes from; under: the ones whose floor lies behind it */
function small(c, i, s, under) {
  const k = PARTS[i].k, q = c.getContext('2d'); c.width = c.height = 120; q.imageSmoothingQuality = 'high';
  if (k === 'walls') { q.drawImage(layer(CORNER, s), 0, 0, 120, 120, 0, 0, 120, 120); return; }
  q.drawImage(under.tiles, 520, 160, 40, 40, 0, 0, 120, 120);
  if (SPOT[k]) q.drawImage(s.tiles, ...SPOT[k], 40, 40, 0, 0, 120, 120);
  else if (k === 'splats') q.drawImage(s.splats, 0, 0, 120, 120, 0, 0, 120, 120);
  else q.drawImage(s[PARTS[i].files[0]], 0, 0, 40, 40, 0, 0, 120, 120);
}
const chips = PARTS.map((p, i) => { const b = add($('chips'), 'button', { title: p.name, onclick: () => { if (open_ === i) { shut(); size(); } else pick(i); } }); b.setAttribute('aria-label', `Swap ${p.name.toLowerCase()}`); add(b, 'canvas'); return b; });

/* ---------- the strip: one piece of every pack ---------- */
const PIECES = 60;
const KIND = { pads: 'ohj', portals: '@w', bomb: '%', spike: '*', gates: 'g', button: 'b', power: 'p', flags: 'RBY', team: '()y[]', floor: '.', walls: '#' };
/* the nearest piece of a kind, for a press on the row of small pictures */
function nearest(k) { let best = null, far = 1e9; field.m.rows.forEach((r, y) => [...r].forEach((c, x) => { const d = Math.hypot(x - field.ball.x, y - field.ball.y); if (KIND[k]?.includes(c) && d < far) { far = d; best = { x: x + 0.5, y: y + 0.5 }; } })); return best; }
const nearStrip = new IntersectionObserver((list) => { for (const e of list) if (e.isIntersecting) { nearStrip.unobserve(e.target); e.target.fill(); } }, { root: $('strip'), rootMargin: '0px 300px' });
function shut() { open_ = -1; focus = null; $('picker').hidden = true; document.body.classList.remove('picking'); chips.forEach((c) => c.classList.remove('on')); nearStrip.disconnect(); $('strip').replaceChildren(); thumbs.clear(); }
async function pick(i, spot_) {
  shut(); open_ = i; const part = PARTS[i]; $('hint').hidden = true; $('picker').hidden = false; document.body.classList.add('picking'); chips[i].classList.add('on'); chips[i].scrollIntoView({ block: 'nearest', inline: 'nearest' });
  focus = part.k === 'balls' || part.k === 'splats' ? null : spot_ ?? nearest(part.k); size();
  $('picker-name').textContent = part.name; $('picker-find').value = '';
  /* a map without portals cannot show them */
  if (part.k === 'portals' && !maps[map].rows.join('').includes('@')) { map = maps.findIndex((m) => m.rows.join('').includes('@')); await wear(look, { newMap: true }); if (open_ !== i) return; focus = nearest(part.k); size(); }
  if (part.k === 'team' && !/[()]/.test(maps[map].rows.join(''))) { map = maps.findIndex((m) => /[()]/.test(m.rows.join(''))); await wear(look, { newMap: true }); if (open_ !== i) return; focus = nearest(part.k); size(); }
  const under = await picture(look[1], 'tiles').catch(() => null); if (open_ !== i || !under) return;
  const sheet = getPicture(`pieces/${part.k}.webp`);
  for (const p of packs) {
    const b = add($('strip'), 'button', { className: 'thumb', title: by(p), onclick: () => { const ids = [...look]; ids[i] = p.id; wear(ids); } }), c = add(b, 'canvas');
    add(b, 'span', { textContent: p.name }); add(b, 'span', { className: 'by', textContent: p.mine ? 'yours' : p.link ? p.maker : 'ours' });
    b.fill = async () => {
      try {
        if (p.link || p.mine) return small(c, i, part.files ? { [part.files[0]]: await picture(p.id, part.files[0]) } : { tiles: await picture(p.id, 'tiles') }, { tiles: under });
        const s = await sheet, q = c.getContext('2d'); c.width = c.height = 120; q.imageSmoothingQuality = 'high'; if (part.k !== 'walls') q.drawImage(under, 520, 160, 40, 40, 0, 0, 120, 120); q.drawImage(s, 0, p.row * PIECES, PIECES, PIECES, 0, 0, 120, 120);
      } catch { /* drop() has taken it away */ }
    };
    thumbs.set(p.id, b);
  }
  for (const [id, b] of thumbs) b.hidden = !inStrip(byId.get(id));
  press(); const on = thumbs.get(look[i]); if (on) $('strip').scrollLeft = on.offsetLeft - $('strip').offsetLeft - $('strip').clientWidth / 2 + 52;
  for (const b of thumbs.values()) nearStrip.observe(b);
}
const press = () => { for (const [id, b] of thumbs) b.setAttribute('aria-pressed', String(id === look[open_])); };
const inStrip = (p) => inKind(p, $('picker-kind').value) && fits(p, $('picker-find').value);
const fits = (p, words) => words.toLowerCase().split(/\s+/).every((w) => `${p.name} ${p.maker}`.toLowerCase().includes(w));
$('picker-find').oninput = $('picker-kind').onchange = () => { for (const [id, b] of thumbs) b.hidden = !inStrip(byId.get(id)); $('strip').scrollLeft = 0; };
$('picker-close').onclick = () => { shut(); size(); };
/* the wheel moves the strip sideways */
$('strip').addEventListener('wheel', (e) => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { e.preventDefault(); $('strip').scrollLeft += e.deltaY; } }, { passive: false });

/* ---------- mouse, finger and keys ---------- */
const KEYS = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'KeyW', 'KeyA', 'KeyS', 'KeyD'];
addEventListener('keydown', (e) => {
  if (e.code === 'Escape' && open_ >= 0) { shut(); size(); return; }
  if (field && seen && !e.ctrlKey && !e.metaKey && !/INPUT|SELECT/.test(document.activeElement.tagName) && ['+', '=', '-'].includes(e.key)) { zoomBy(e.key === '-' ? 1 / 1.25 : 1.25); return; }
  if (!KEYS.includes(e.code) || !field || !seen || e.ctrlKey || e.metaKey || e.altKey || /INPUT|SELECT/.test(document.activeElement.tagName) ) return; e.preventDefault(); field.self = false; field.keys.add(e.code);
});
addEventListener('keyup', (e) => field?.keys.delete(e.code)); addEventListener('blur', () => field?.keys.clear());
const spot = (e) => { const r = canvas.getBoundingClientRect(); return { x: ((e.clientX - r.left) * W) / r.width, y: ((e.clientY - r.top) * H) / r.height }; };
const aim = (e) => { const p = spot(e); field.self = false; field.aim = [cx + (p.x - W / 2) / S, cy + (p.y - H / 2) / S]; };
/* a short press swaps the piece; a longer one, or a drag, rolls the ball there */
let held = null;
const unmark = () => { over = null; $('tip').hidden = true; };
const fingers = new Map(); let pinch = null; const apart = () => { const [a, b] = [...fingers.values()]; return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); };
addEventListener('pointerdown', (e) => { if (e.target === canvas && e.pointerType === 'touch') { fingers.set(e.pointerId, e); if (fingers.size === 2) { clearTimeout(held?.timer); held = null; field.aim = null; pinch = { d: apart(), z: goal / base }; } } });
addEventListener('pointermove', (e) => { if (!fingers.has(e.pointerId)) return; fingers.set(e.pointerId, e); if (pinch && fingers.size === 2) zoomTo((pinch.z * apart()) / Math.max(20, pinch.d)); });
for (const end of ['pointerup', 'pointercancel']) addEventListener(end, (e) => { fingers.delete(e.pointerId); if (!fingers.size) pinch = null; });
/* the wheel zooms; when the whole map is seen, turning on moves the page */
canvas.addEventListener('wheel', (e) => { if (!field || (e.deltaY > 0 && whole && !e.ctrlKey)) return; e.preventDefault(); zoomBy(Math.exp(-Math.max(-120, Math.min(120, e.deltaY * (e.deltaMode ? 30 : 1))) * (e.ctrlKey ? 0.01 : 0.0018))); }, { passive: false });
$('nearer').onclick = () => zoomBy(1.35); $('farther').onclick = () => zoomBy(1 / 1.35);
canvas.onpointerdown = (e) => { if (!field || e.button || pinch || (e.pointerType === 'touch' && !e.isPrimary)) return; canvas.setPointerCapture(e.pointerId); const at = spot(e); held = { e, piece: pieceAt(field, cx + (at.x - W / 2) / S, cy + (at.y - H / 2) / S, e.pointerType === 'mouse' ? 0 : 0.35), timer: setTimeout(() => { held.roll = true; unmark(); aim(held.e); }, 260) }; };
canvas.onpointermove = (e) => {
  if (!field) return;
  if (!held) { if (e.pointerType === 'mouse') over = spot(e); return; }
  if (!held.roll && Math.hypot(e.clientX - held.e.clientX, e.clientY - held.e.clientY) > 12) { clearTimeout(held.timer); held.roll = true; unmark(); }
  if (held.roll) aim(e);
};
canvas.onpointerup = () => { if (!held) return; clearTimeout(held.timer); const { roll, piece } = held; held = null; field.aim = null; if (!roll) pick(PARTS.findIndex((p) => p.k === piece.k), { x: piece.x + 0.5, y: piece.y + 0.5 }); };
canvas.onpointercancel = () => { clearTimeout(held?.timer); held = null; if (field) field.aim = null; };
canvas.onpointerleave = unmark;
if (matchMedia('(pointer: coarse)').matches) $('hint').textContent = 'Tap a piece on the field to swap it. Hold a finger where the ball should go.';

const shown = () => { const l = packs.filter((p) => !cards.get(p.id)?.hidden); return l.length ? l : packs; };
const next = (by) => { const l = shown(), at = l.findIndex((p) => p.id === look[0]); wear(same(l[(at + by + l.length) % l.length].id)); };
$('prev').onclick = () => next(-1); $('next').onclick = () => next(1);
$('map').onclick = () => { map = (map + 1) % maps.length; wear(look, { newMap: true }); };
$('undo').onclick = () => { const was = past.pop(); if (was) wear(known(was), { back: true }); };

/* ---------- "Surprise me" ---------- */
const surprise = () => { const all_ = packs.filter((p) => !p.mine); return surpriseMix(all_, $('only-liked').checked ? all_.filter((p) => liked.packs.has(p.id)) : all_); };
$('surprise').onclick = async () => { $('surprise').disabled = true; try { await wear(surprise()); } finally { $('surprise').disabled = false; } };

/* ---------- the cards ---------- */
const cards = new Map(), TAGS = { all: 'Every look', dark: 'Dark', day: 'Light', flat: 'Flat', painted: 'Painted', neon: 'Neon', pixel: 'Pixel art' };
let tag = 'all', kind = 'all', placed = 'all';
const KINDS = [{ id: 'liked', name: 'Favorites' }, { id: 'all', name: 'All packs' }, ...categories];
const inKind = (p, k) => k === 'all' || (k === 'liked' ? liked.packs.has(p.id) : p.in.includes(k));
/* a card's picture is only fetched when the card comes into view */
const nearCard = new IntersectionObserver((list) => { for (const e of list) if (e.isIntersecting) { nearCard.unobserve(e.target); e.target.fill(); } }, { rootMargin: '150px' });
function scenery(c, s) { const q = c.getContext('2d'); q.fillStyle = '#0b0d12'; q.fillRect(0, 0, 640, 400); for (const [n, x, y, z, u, v] of scene) q.drawImage(s[FILES[n]], x, y, z, z, u, v, z, z); }
async function preview(p, c) {
  try {
    scenery(c, await all(FILES, (f) => picture(p.id, f)));
  } catch { /* drop() has taken the card away */ }
}
for (const p of packs) if (!p.mine) {
  const c = add($('cards'), 'article', { className: 'card' }), top = add(c, 'button', { className: 'look' }); top.setAttribute('aria-label', `Try ${p.name} above`);
  const pic = p.link ? add(top, 'canvas', { width: 640, height: 400 }) : add(top, 'img', { alt: '', width: 640, height: 400 });
  c.fill = () => { if (p.link) preview(p, pic); else pic.src = `previews/${p.id}.webp`; }; nearCard.observe(c);
  add(c, 'button', { onclick: () => like(p.id), className: 'star' });
  const d = add(c, 'div'); add(d, 'strong', { textContent: p.name });
  if (p.link) { const l = add(d, 'p', { textContent: 'By ' }); add(l, 'a', { href: p.link, target: '_blank', rel: 'noopener', textContent: p.maker }); } else { add(d, 'p', { textContent: p.about }); add($('base'), 'option', { value: p.id, textContent: p.name }); }
  add(d, 'button', { textContent: 'Put it on', className: 'main', onclick: () => { wear(same(p.id)); putOn(same(p.id)); } }).setAttribute('aria-label', `Put ${p.name} on`);
  top.onclick = () => { shut(); wear(same(p.id)); canvas.scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth' }); };
  cards.set(p.id, c);
}
const makers = new Map(); for (const p of packs) if (!p.mine) makers.set(p.maker, (makers.get(p.maker) ?? 0) + 1);
for (const [m, n] of [...makers].sort((a, b) => a[0].replace(/^_/, '').localeCompare(b[0].replace(/^_/, ''), 'en', { sensitivity: 'base' }))) add($('maker'), 'option', { value: m, textContent: `${m} (${n})` });
function sift() {
  const w = $('find').value, m = $('maker').value, ok = (p, k, t) => inKind(p, k) && (t === 'all' || p.tags.includes(t)) && (!m || p.maker === m) && fits(p, w); let n = 0;
  /* in a category, the packs whose main category it is come first */
  const all_ = packs.filter((p) => !p.mine); for (const p of shelf) if (cards.has(p.id)) cards.get(p.id).hidden = !!w && !fits(p, w);
  if (kind !== placed) { placed = kind; $('cards').append(...all_.map((p, i) => [p.in[0] === kind ? i : i + 1e4, cards.get(p.id)]).sort((x, y) => x[0] - y[0]).map(([, c]) => c)); }
  for (const p of all_) { const yes = ok(p, kind, tag); cards.get(p.id).hidden = !yes; n += yes; }
  const mixes = kind === 'liked' && tag === 'all' && !m && !w ? liked.mixes.length : 0; $('saved').hidden = !mixes;
  $('none').hidden = n + mixes > 0; $('none').textContent = kind === 'liked' && !liked.packs.size && !liked.mixes.length ? 'No favorites yet. Press the star on a pack, or beside the name of your mix.' : 'No pack fits. Try another word or look.';
  const row = (box, list, now, many, set) => $(box).replaceChildren(...list.map(([id, words], i) => { const b = Object.assign(document.createElement('button'), { textContent: `${words} (${all_.filter((p) => many(p, id)).length + (id === 'liked' ? liked.mixes.length : 0)})`, onclick: () => { set(id); sift(); $(box).children[i].focus(); } }); b.setAttribute('aria-pressed', String(id === now)); return b; }));
  row('kinds', KINDS.map((k) => [k.id, k.name]), kind, (p, id) => ok(p, id, tag), (id) => { kind = id; });
  row('tags', Object.entries(TAGS), tag, (p, id) => ok(p, kind, id), (id) => { tag = id; });
}
for (const k of [KINDS[1], { id: 'my', name: 'My packs' }, KINDS[0], ...categories]) add($('picker-kind'), 'option', { value: k.id, textContent: k.name });
$('like').onclick = () => like(mixText(look));
/* saved mixes have cards of their own, seen under Favorites */
function savedMixes() {
  $('saved').replaceChildren(...liked.mixes.map((text, i) => {
    const ids = readMix(text), from = [...new Set(ids)].map(nameOf), name = `Mix ${liked.mixes.length - i}`, c = Object.assign(document.createElement('article'), { className: 'card' });
    const top = add(c, 'button', { className: 'look', onclick: () => { shut(); wear(ids); canvas.scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth' }); } }); top.setAttribute('aria-label', `Show ${name} above`);
    const pic = add(top, 'canvas', { width: 640, height: 400 }); star(add(c, 'button', { onclick: () => like(text) }), text, name);
    const d = add(c, 'div'); add(d, 'strong', { textContent: name }); add(d, 'p', { textContent: `From ${from.join(', ')}.` });
    add(d, 'button', { textContent: 'Put it on', className: 'main', onclick: () => { wear(ids); putOn(ids); } });
    c.fill = () => sheets(ids).then((s) => scenery(pic, s), () => {}); nearCard.observe(c); return c;
  }));
}
$('find').oninput = $('maker').onchange = sift; savedMixes(); myCards();
/* a pack whose pictures do not load is not shown at all */
function drop(id) {
  if (!byId.has(id) || isMine(id)) return; byId.delete(id); packs = packs.filter((p) => p.id !== id); cards.get(id)?.remove(); cards.delete(id); thumbs.get(id)?.remove(); thumbs.delete(id);
  past = past.filter((ids) => !ids.includes(id)); liked.mixes = liked.mixes.filter((m) => !m.split('.').includes(id)); savedMixes(); sift();
}

/* ---------- the browser script: it holds what is on, the favorites and the saved mixes, for this page and for the game ---------- */
const GAME = 'https://tagpro.koalabeast.com/textures/', script = { version: '', on: '', name: '' }, WISH = 'flag-packs-wish', TRY = 'flag-packs-try';
const note = (key, value) => { try { if (value === undefined) return sessionStorage.getItem(key) ?? ''; if (value) sessionStorage.setItem(key, value); else sessionStorage.removeItem(key); } catch { /* then the wish is forgotten */ } return ''; };
const ask = (what, value = '') => window.postMessage({ flagPacks: 'page', ask: what, value }, location.origin);
addEventListener('message', (e) => {
  if (e.source !== window || e.data?.flagPacks !== 'script') return; let s; try { s = JSON.parse(e.data.state); } catch { return; }
  const start = !script.version; script.version = s.version; script.on = s.on; script.name = s.name ?? '';
  /* the first time, what this browser kept without the script goes into it; from then on the script's list counts */
  if (start && (!s.liked.sent || !liked.sent) && (liked.packs.size || liked.mixes.length)) { for (const id of s.liked.packs) if (byId.has(id)) liked.packs.add(id); liked.mixes = [...new Set([...liked.mixes, ...s.liked.mixes])]; keepLiked(); }
  else { liked.packs = new Set(s.liked.packs.filter((id) => byId.has(id))); liked.mixes = s.liked.mixes.filter((m) => readMix(m)?.every((id) => byId.has(id))); liked.sent = true; keepLiked(false); }
  const wish = note(WISH); if (wish) { note(WISH, null); if (readMix(wish)) { wear(readMix(wish)); $('wish').hidden = false; $('wish').textContent = 'The script is there. Now press Put it on.'; } } note(TRY, null);
  setup(); stars(); savedMixes(); sift();
});
const isNew = (v, least = 3) => { const [a, b] = v.split('.').map(Number); return a > 1 || (a === 1 && b >= least); };
function setup() {
  const old = document.documentElement.dataset.packScript ?? '', ready = !!script.version && isNew(script.version); $('setup').dataset.state = ready ? 'ready' : 'none'; $('steps').hidden = ready; $('ready').hidden = !ready;
  /* from 1.4.0 on the script only says that a pack is on when the game's textures page has saved it */
  const sure = ready && isNew(script.version, 4); $('newer').hidden = !ready || sure;
  if (ready) { $('on-now').textContent = !sure ? 'The script is there.' : script.name ? `${script.name} is saved. You see it from your next game.` : 'Your own textures of the game are on.'; $('back').hidden = sure && !script.name; }
  else if (old) $('setup-title').textContent = 'Install the new version of the script once';
  $('wear').textContent = sure && (script.on ? script.on === mixText(look) : !!script.name && !mixed() && isMine(look[0]) && byId.get(look[0]).name === script.name) ? 'Put it on again' : 'Put it on';
}
$('back').onclick = () => { const v4 = isNew(script.version, 4); if (!v4) ask('back'); open(v4 ? `${GAME}#back` : GAME, '_blank'); };
$('get').href = /firefox/i.test(navigator.userAgent) ? 'https://addons.mozilla.org/firefox/addon/violentmonkey/' : 'https://www.tampermonkey.net/'; $('allow').hidden = /firefox/i.test(navigator.userAgent);
/* back from installing: the script starts with the page, so the page loads itself once more */
$('install').onclick = () => note(TRY, 'yes');
const again = () => { if (note(TRY) === 'yes' && !script.version && document.visibilityState === 'visible') { note(TRY, 'looked'); location.reload(); } };
addEventListener('focus', () => setTimeout(again, 400)); document.addEventListener('visibilitychange', () => setTimeout(again, 400));
$('check').onclick = () => { note(TRY, 'looked'); location.reload(); };
/* a pack or mix in words */
const called = (ids) => (ids.every((id) => id === ids[0]) ? nameOf(ids[0]) : 'Your mix');
/* the nine addresses, in the order of the boxes. '' for a picture of your own that has none yet */
const nineAt = (ids) => NINE.map((f) => { const id = f === 'tiles' ? ids[0] : ids[PARTS.findIndex((p) => p.files?.includes(f))]; return f === 'tiles' && tilesMixed(ids) ? '' : isMine(id) ? byId.get(id).at[f] ?? '' : id === MINE || id === DRAFT ? '' : new URL(pictureAt(HERE, id, f), HERE).href; });
/* a pack as the line of text that the script reads */
const asLine = (name, at) => `flag-packs:${btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify([[name, ...at]])))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')}`;
const bring = (id) => $(id).scrollIntoView({ block: 'center', behavior: calm.matches ? 'auto' : 'smooth' });
/* the game's own textures page saves the pack: there the script fills in the nine boxes and presses Import Textures. Only what is saved there is sure to be seen in a game */
function putOn(ids) {
  if (isLoose(ids)) return; const name = called(ids); let hash = `#mix=${mixText(ids)}`;
  if (ids.some(isMine)) {
    const at = nineAt(ids); if (at.some((a) => !a)) { needs(); bring('need'); if (ids.every((id) => id === ids[0])) $('need-text').focus({ preventScroll: true }); return; }
    hash = `#${isNew(script.version || '0.0', 4) ? 'own' : 'take'}=${asLine(name, at)}`;
  }
  if (script.version && isNew(script.version)) {
    $('on-now').textContent = `${name} is being saved on the game's textures page, in the other tab.`;
    if (!open(GAME + hash, '_blank')) { $('on-now').textContent = 'Your browser stopped the other tab. Allow this page to open it, then press Put it on again.'; bring('setup'); } return;
  }
  note(WISH, mixText(ids)); $('wish').hidden = false; $('wish').textContent = `${name} goes on as soon as the script is there.`; bring('setup');
}
$('copy').onclick = async () => {
  if (isLoose(look)) { $('copied').textContent = 'Save it to My packs first. Then this page says what the game needs.'; return; }
  const at = nineAt(look), text = at.join('\n'); if (at.some((a) => !a) && !tilesMixed(look)) { needs(); bring('need'); return; } if (!at[0]) { $('copied').textContent = 'The tiles of a mix have no address of their own. Download the pictures below and put them on a site that hosts pictures.'; return; }
  try { await navigator.clipboard.writeText(text); $('copied').textContent = 'Copied: tiles, three boosts, three portals, splats, gravity well, in the order of the boxes on the game\'s textures page.'; } catch { $('copied').textContent = text; }
};
$('wear').onclick = () => putOn(look); ask('state'); setup(); if (note(TRY) === 'looked') $('missing').hidden = false;

/* ---------- the link and the file ---------- */
$('link').onclick = async () => {
  if (isLoose(look) || look.some(isMine)) { $('mix-said').textContent = 'Your own pictures do not fit into a link. Press Export and send the file instead.'; return; }
  const words = HERE + (mixed() ? `#mix=${mixText(look)}` : `#${look[0]}`);
  try { await navigator.clipboard.writeText(words); $('mix-said').textContent = 'Copied. Whoever opens the link sees this field with the same pieces.'; } catch { $('mix-said').textContent = words; }
};
const png = async (p) => { let c = p; if (!c.toBlob) { c = Object.assign(document.createElement('canvas'), { width: p.width, height: p.height }); c.getContext('2d').drawImage(p, 0, 0); } return new Uint8Array(await (await new Promise((ok) => c.toBlob(ok, 'image/png'))).arrayBuffer()); };
function save(files, name) { const a = add(document.body, 'a', { href: URL.createObjectURL(new Blob([zip(files)], { type: 'application/zip' })), download: name }); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
/* who made each piece: { piece: { name, maker, link } }. Your own pack remembers it for the pieces it took from others */
const creditOf = (id, k) => { if (id === MINE) return { name: `Your colors on ${nameOf($('base').value)}`, maker: 'Flag texture packs', link: `${HERE}#${$('base').value}` }; const p = byId.get(id); return p.mine ? p.from[k] ?? { name: p.name, maker: p.maker, link: '' } : { name: p.name, maker: p.maker, link: p.link ?? `${HERE}#${p.id}` }; };
const creditsOf = (ids) => Object.fromEntries(PARTS.map((q, i) => [q.k, creditOf(ids[i], q.k)]));
function makersText(from) {
  const used = [...new Map(Object.values(from).filter((c) => c.link).map((c) => [c.link, c])).values()], ours_ = (c) => c.maker === 'Flag texture packs';
  return ['Who made the pieces in these pictures', '', ...PARTS.filter((q) => from[q.k]).map((q) => { const c = from[q.k]; return `${q.name}: ${c.name}${c.maker ? ` by ${c.maker}` : ''}`; }), ...(used.length ? ['', 'Where they come from', '', ...used.map((c) => `${c.name}: ${c.link}`)] : []), '',
    ...(used.some(ours_) ? ['The packs of Flag texture packs are free to use under CC BY 4.0: name "Flag texture packs", link to the page and say what you changed.'] : []),
    ...(used.some((c) => !ours_(c)) ? ['The other packs belong to their makers. Ask them before you use their pictures for anything but your own game.'] : []), ''].join('\r\n');
}
const text8 = (t) => new TextEncoder().encode(t);
/* the nine pictures of what is on, as PNG files; pictures you uploaded keep every byte */
async function filesOf(ids) {
  const s = await sheets(ids);
  return all(NINE, async (f) => { const id = f === 'tiles' ? (tilesMixed(ids) ? '' : ids[0]) : ids[PARTS.findIndex((p) => p.files?.includes(f))], p = id === DRAFT ? draft : byId.get(id); return p?.pictures?.[f] ?? png(s[f]); });
}
/* one pack as files in a folder: the pictures, pack.json, and who made what when others had a part in it */
function folder({ name, maker = '', from = {}, at = {}, pictures }, dir) {
  const addresses = Object.fromEntries(Object.entries(at).map(([f, address]) => [f, { address, sum: sum(pictures[f]) }]));
  return [...NINE.map((f) => [`${dir}/${f}.png`, pictures[f]]), [`${dir}/pack.json`, text8(`${JSON.stringify({ name, maker, ...(Object.keys(from).length ? { from } : {}), ...(Object.keys(addresses).length ? { addresses } : {}) }, null, 2)}\n`)], ...(Object.keys(from).length ? [[`${dir}/makers.txt`, text8(makersText(from))]] : [])];
}
async function exportNow(ids, said) {
  const one = ids.every((id) => id === ids[0]), p = one ? byId.get(ids[0]) : null, name = p ? p.name : one ? 'My pack' : 'My mix', dir = p?.mine ? fileName(name) : p ? fileName(name) : one ? 'my-pack' : 'my-mix';
  save(folder(p?.mine ? p : { name, maker: p?.maker ?? '', from: creditsOf(ids), pictures: await filesOf(ids) }, dir), `${dir}.zip`);
  const words = `Saved as ${dir}.zip: nine pictures and a small file with the name.`; if (said) said.textContent = words; else toast(words);
}
const download = (said) => exportNow([...look], said);
$('nine').onclick = () => download($('mix-said'));

/* ---------- your own colors ---------- */
const color = (id) => $(`c-${id}`).value, chosen = () => ({ wall: color('wall'), floor: color('floor'), red: color('red'), blue: color('blue') });
async function paint() {
  const c = chosen(), from = await all(FILES, (f) => picture($('base').value, f)); own = recolor(from, c); await wear(same(MINE));
  $('said').textContent = Math.abs(bright(rgb(c.wall.slice(1))) - bright(rgb(c.floor.slice(1)))) < 28 ? 'Walls and floor are almost equally bright. Make one lighter, so that everybody sees the walls.' : 'You see it on the field at the top.';
}
for (const id of ['c-wall', 'c-floor', 'c-red', 'c-blue', 'base']) $(id).addEventListener('input', paint);
$('lucky').onclick = () => {
  const hsl = (h, s, l) => { const f = (n) => { const k = (n + h / 30) % 12; return Math.round(255 * (l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, '0'); }; return `#${f(0)}${f(8)}${f(4)}`; };
  const h = Math.random() * 360, dark = Math.random() < 0.6; $('c-wall').value = hsl(h, 0.35, dark ? 0.6 : 0.42); $('c-floor').value = hsl((h + 150 + Math.random() * 60) % 360, 0.18, dark ? 0.14 : 0.88);
  $('base').selectedIndex = Math.floor(Math.random() * ours.length); paint();
};
$('save').onclick = async () => { if (!own || !look.every((id) => id === MINE)) await paint(); await download($('said')); $('said').textContent += ' Send it in below, or paint on.'; };
$('keep-paint').onclick = async () => { if (!own || !look.every((id) => id === MINE)) await paint(); name_(false); };

/* ---------- "My packs" ---------- */
/* what just happened, and Undo for it */
let undoIt = null;
function toast(words, undo = null) { undoIt = undo; $('toast-text').textContent = words; $('toast-undo').hidden = !undo; $('toast').hidden = false; }
$('toast-undo').onclick = () => { const u = undoIt; $('toast').hidden = true; u?.(); }; $('toast-close').onclick = () => { $('toast').hidden = true; };
const names = (not) => shelf.filter((p) => p !== not).map((p) => p.name);
/* writes a pack down; false when the browser has no room for it. Without a store it lasts until the page is closed */
async function write(p) {
  if (!lasting) return true;
  try { await keepPack(p); if (!/firefox/i.test(navigator.userAgent)) navigator.storage?.persist?.(); return true; } catch { toast(`There is no room left in this browser, so ${p.name} was not saved. Export it, or delete a pack.`); return false; }
}
async function newPack({ name, maker = '', from = {}, at = {}, pictures }) {
  const p = { id: `my-${Array.from(crypto.getRandomValues(new Uint8Array(10)), (n) => (n % 36).toString(36)).join('')}`, name: freeName(cleanName(name) || 'My pack', names()), maker: cleanName(maker), from, at, pictures, made: Date.now() + shelf.length / 1000 };
  if (!(await write(p))) return null; shelve(p); myCards(); return p;
}
function myCards() {
  for (const id of [...cards.keys()]) if (id.startsWith('my-') && (!isMine(id) || !cards.get(id).isConnected)) cards.delete(id);
  $('my-cards').replaceChildren(...shelf.map((p) => {
    const c = Object.assign(document.createElement('article'), { className: 'card' }), top = add(c, 'button', { className: 'look', onclick: () => { shut(); wear(same(p.id)); canvas.scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth' }); } }); top.setAttribute('aria-label', `Try ${p.name} above`);
    const pic = add(top, 'canvas', { width: 640, height: 400 }), d = add(c, 'div'); add(d, 'strong', { textContent: p.name }); if (p.maker) add(d, 'p', { textContent: `By ${p.maker}` });
    const does = (to, textContent, onclick, className = '') => add(to, 'button', { textContent, onclick, className }).setAttribute('aria-label', `${textContent}: ${p.name}`);
    does(d, 'Put it on', () => { wear(same(p.id)).then(() => putOn(same(p.id))); }, 'main'); const row = add(d, 'span', { className: 'does' });
    does(row, 'Export', () => exportNow(same(p.id))); does(row, 'Rename', () => rename(p, d)); does(row, 'Copy', () => copyOf(p)); does(row, 'Delete', () => remove(p));
    c.fill = () => preview(p, pic); nearCard.observe(c); c.classList.toggle('on', !mixed() && look[0] === p.id); cards.set(p.id, c); return c;
  }));
  $('my-none').hidden = shelf.length > 0; $('export-all').hidden = shelf.length < 2; $('my-kept').textContent = lasting ? 'Your packs are kept in this browser.' : 'This browser keeps nothing for this page, so export your packs before you close it.'; sift();
}
function rename(p, d) {
  const form = Object.assign(document.createElement('form'), { className: 'rename' }), name = add(form, 'input', { value: p.name, maxLength: 40 }), maker = add(form, 'input', { value: p.maker, maxLength: 40, placeholder: 'Maker' }); name.setAttribute('aria-label', 'New name'); maker.setAttribute('aria-label', 'Maker');
  add(form, 'button', { textContent: 'Save', className: 'main' }); add(form, 'button', { type: 'button', textContent: 'Cancel', onclick: myCards }); d.replaceChildren(form); name.select();
  form.onsubmit = async (e) => {
    e.preventDefault(); const was = { name: p.name, maker: p.maker }; Object.assign(p, { name: freeName(cleanName(name.value) || p.name, names(p)), maker: cleanName(maker.value) });
    if (!(await write(p))) Object.assign(p, was); myCards(); if (look.includes(p.id)) wear(look, { back: true });
  };
}
async function copyOf(p) { const n = await newPack({ ...p, from: { ...p.from }, at: { ...p.at } }); if (n) toast(`${n.name} is in My packs.`); }
async function remove(p) {
  const place = shelf.indexOf(p), was = look, mixes = liked.mixes;
  try { if (lasting) await forget(p.id); } catch { toast(`${p.name} could not be deleted.`); return; }
  shut(); shelf = shelf.filter((q) => q !== p); byId.delete(p.id); packs = packs.filter((q) => q !== p); liked.mixes = liked.mixes.filter((m) => !m.split('.').includes(p.id)); if (liked.mixes.length !== mixes.length) keepLiked(); savedMixes(); myCards(); if (was.includes(p.id)) wear(known(was), { back: true });
  toast(`${p.name} is deleted.`, async () => { if (!(await write(p))) return; shelve(p, Math.min(place, shelf.length)); if (liked.mixes.length !== mixes.length) { liked.mixes = mixes; keepLiked(); } savedMixes(); myCards(); if (was.includes(p.id)) wear(was, { back: true }); toast(`${p.name} is back.`); });
}

/* the small form on the field: name what is on, and for an upload choose where missing pictures come from */
let saving = null;
function name_(upload, words = '') {
  shut(); saving = { upload, ids: [...look] }; const gone = upload ? NINE.filter((f) => !draft.pictures[f]) : []; $('hint').hidden = true; document.body.classList.add('naming');
  $('keep').hidden = false; $('keep-title').textContent = upload ? 'Your upload' : 'Save to My packs'; $('keep-name').value = freeName(upload ? draft.name : mixed() ? 'My mix' : look[0] === MINE ? 'My colors' : nameOf(look[0]), names()); $('keep-maker').value = upload ? draft.maker : '';
  $('keep-fill').hidden = !gone.length; $('keep-gone').textContent = `Missing: ${gone.join(', ')}. Take ${gone.length === 1 ? 'it' : 'them'} from`; $('keep-said').textContent = words; if (gone.length) { $('keep-from').replaceChildren(); for (const p of packs) add($('keep-from'), 'option', { value: p.id, textContent: by(p) }); $('keep-from').value = draft.fill; }
  size(); canvas.scrollIntoView({ block: 'end', behavior: calm.matches ? 'auto' : 'smooth' }); $('keep-name').focus({ preventScroll: true }); $('keep-name').select();
}
function closeForm() { $('keep').hidden = true; document.body.classList.remove('naming'); saving = null; size(); }
$('keep-from').onchange = () => { draft.fill = $('keep-from').value; wear(same(DRAFT), { back: true }); };
$('keep-stop').onclick = () => { const upload = saving?.upload; closeForm(); if (upload) { const was = draft.before; draft = null; past = past.filter((ids) => !ids.includes(DRAFT)); wear(known(was), { back: true }); } };
$('keep').onsubmit = async (e) => {
  e.preventDefault(); if (!saving) return; const { upload, ids } = saving; $('keep-save').disabled = true;
  try {
    const from = {}, at = {}, credit = creditsOf(upload ? same(draft.fill) : ids);
    if (upload) { for (const q of PARTS) { if ((q.files ?? ['tiles']).some((f) => !draft.pictures[f])) from[q.k] = draft.from[q.k] ?? credit[q.k]; else if (draft.from[q.k]) from[q.k] = draft.from[q.k]; } } else Object.assign(from, credit);
    /* pictures of the gallery have an address already */
    const there = nineAt(upload ? same(draft.fill) : ids); NINE.forEach((f, i) => { const a = upload && draft.pictures[f] ? draft.at[f] : there[i]; if (a) at[f] = a; });
    const pictures = await filesOf(ids), p = await newPack({ name: $('keep-name').value, maker: $('keep-maker').value, from, at, pictures }); if (!p) return;
    closeForm(); past = past.filter((l) => !l.includes(DRAFT)); if (upload) draft = null; await wear(same(p.id), { back: true }); toast(`${p.name} is in My packs.`);
  } catch { $('keep-said').textContent = 'A picture could not be loaded. Choose another pack for the missing ones, or try again.'; } finally { $('keep-save').disabled = false; }
};
$('save-my').onclick = () => name_(false);
$('export').onclick = () => exportNow([...look]);
$('export-all').onclick = () => { const used = []; save(shelf.flatMap((p) => { const dir = freeName(fileName(p.name), used); used.push(dir); return folder(p, dir); }), 'my-packs.zip'); toast(`Saved as my-packs.zip: ${shelf.length} packs.`); };

/* files from the button, from a drop or from Import. One pack is shown first and then named; Import and several packs go straight in */
async function takeFiles(list, straight) {
  if (!list.length) return; toast('Reading the files.'); const { packs: news, said } = await readPacks(list), words = said.slice(0, 4).join(' ') + (said.length > 4 ? ` ${said.length - 4} more files were left out.` : '');
  if (!news.length) { toast(words); return; }
  const whole_ = (p) => NINE.every((f) => p.pictures[f]), fill = !mixed() && byId.has(look[0]) ? look[0] : START;
  if (news.length === 1 && !(straight && whole_(news[0]))) {
    $('toast').hidden = true; const before = isLoose(look) ? same(START) : look; draft = { ...news[0], fill, before }; await wear(same(DRAFT), { back: true }); name_(true, words); return;
  }
  const done = [];
  for (const p of news) {
    const from = { ...p.from }, at = { ...p.at }, pictures = { ...p.pictures }, there = nineAt(same(START));
    if (!whole_(p)) { for (const q of PARTS) if ((q.files ?? ['tiles']).some((f) => !pictures[f])) from[q.k] ??= creditOf(START, q.k); for (const [i, f] of NINE.entries()) if (!pictures[f]) { pictures[f] = await png(await picture(START, f)); at[f] = there[i]; } }
    const n = await newPack({ ...p, from, at, pictures }); if (!n) return; done.push(n);
  }
  const some = news.filter((p) => !whole_(p)).length; await wear(same(done[0].id));
  toast(`${done.length === 1 ? `${done[0].name} is` : `${done.length} packs are`} in My packs.${some ? ` Missing pictures were taken from ${nameOf(START)}.` : ''}${words ? ` ${words}` : ''}`);
}
let straight = false; const read = (list) => takeFiles(list, straight).catch(() => toast('The files could not be read.'));
$('upload').onclick = () => { straight = false; $('files').click(); }; $('import').onclick = () => { straight = true; $('files').click(); }; $('upload-folder').onclick = () => { straight = false; $('folder').click(); };
if (!('webkitdirectory' in $('folder')) || matchMedia('(pointer: coarse)').matches) $('upload-folder').hidden = true;
for (const id of ['files', 'folder']) $(id).onchange = (e) => { const list = chosenFiles(e.target.files); e.target.value = ''; read(list); };
const hasFiles = (e) => [...(e.dataTransfer?.types ?? [])].includes('Files');
addEventListener('dragover', (e) => { if (hasFiles(e)) { e.preventDefault(); $('drop').hidden = false; } }); addEventListener('dragleave', (e) => { if (!e.relatedTarget) $('drop').hidden = true; });
addEventListener('drop', async (e) => { $('drop').hidden = true; if (!hasFiles(e)) return; e.preventDefault(); straight = false; const list = dropped(e.dataTransfer); read(await list.catch(() => [])); });

/* ---------- web addresses for your own pictures: the game takes nothing else ---------- */
function needs() {
  const mix_ = mixed(), p = byId.get(look[0]), gone = look.some(isMine) ? NINE.filter((f, i) => !nineAt(look)[i]) : []; $('need').hidden = !gone.length; if (!gone.length) return;
  $('need-form').hidden = mix_; $('need-title').textContent = mix_ ? 'This mix has pieces of your own' : `${p.name} needs web addresses for the game`;
  $('need-words').textContent = mix_ ? 'The game only takes pictures that have a web address. Press Save to My packs, and this place says which pictures need one.' : `The game only takes pictures that have a web address, so put ${gone.length === 1 ? 'this picture' : `these ${gone.length} pictures`} on a site that hosts pictures and paste the ${gone.length === 1 ? 'address' : 'addresses'} here: ${gone.join(', ')}.`;
  $('need-get').textContent = gone.length === 1 ? 'Download the picture' : 'Download these pictures'; $('need-said').textContent = '';
}
$('need-get').onclick = async () => { const p = byId.get(look[0]), gone = NINE.filter((f) => !p.at[f]); if (gone.length === 1) { const a = add(document.body, 'a', { href: URL.createObjectURL(new Blob([p.pictures[gone[0]]], { type: 'image/png' })), download: `${gone[0]}.png` }); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); } else save(gone.map((f) => [`${f}.png`, p.pictures[f]]), `${fileName(p.name)} pictures.zip`); };
$('need-form').onsubmit = async (e) => {
  e.preventDefault(); const p = byId.get(look[0]), gone = NINE.filter((f) => !p.at[f]), given = $('need-text').value.match(/https?:\/\/[^\s"'<>|,;]+/g) ?? [], rest = [], got = {}; if (!given.length) { $('need-said').textContent = 'There is no address in this text that begins with https.'; return; }
  for (const a of given) { const f = fileOf(a.split(/[?#]/)[0]); if (f && gone.includes(f) && !got[f]) got[f] = a; else if (!f) rest.push(a); }
  for (const f of gone) if (!got[f] && rest.length) got[f] = rest.shift();
  $('need-save').disabled = true; $('need-said').textContent = 'Looking at the pictures.'; const said = [];
  for (const [f, a] of Object.entries(got)) {
    const at = cleanAddress(a); if (!at) { said.push(`The address for ${f} must begin with https and be no longer than 250 letters.`); continue; }
    const i = await Promise.race([getPicture(at), new Promise((ok) => { setTimeout(ok, 15000); })]).catch(() => null); if (!i) { said.push(`The picture for ${f} did not load from its address. It must lead to the picture itself, and the site must let other pages use it.`); continue; }
    const wrong = wrongSize(f, i.naturalWidth, i.naturalHeight); if (wrong) { said.push(`The picture at the address for ${f} ${wrong}.`); continue; }
    p.at[f] = at;
  }
  $('need-save').disabled = false; await write(p); $('need-text').value = ''; const left = NINE.filter((f) => !p.at[f]); if (look[0] === p.id) needs(); $('need-said').textContent = said.join(' ');
  if (!left.length) toast(`${p.name} is ready for the game. Press Put it on.`);
};
addEventListener('hashchange', () => { if (location.hash !== '#paint') wear(fromLink()); });
await wear(look, { start: true }); requestAnimationFrame(loop);
