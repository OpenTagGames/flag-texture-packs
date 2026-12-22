/* The gallery and the mixer. It builds itself from packs.json (our own packs) and theirs.json (packs by other makers, whose pictures
   load from their public repository): a new pack there is a new card here. */
import { Field, FILES, layer, pieceAt } from './field.js';
import { PARTS, IN_TILES, THEIRS, pictureAt, mixText, readMix, mixAddresses, layTiles, getPicture, surpriseMix, rgb, bright } from './mix.js';
import { recolor, zip } from './paint.js';
const $ = (id) => document.getElementById(id), HERE = location.href.split(/[?#]/)[0].replace(/[^/]*$/, '');
const add = (to, tag, more = {}) => to.appendChild(Object.assign(document.createElement(tag), more));
const [{ packs: ours }, { packs: theirs }, maps, colors, scene, { categories }] = await Promise.all(['packs.json', 'theirs.json', 'maps.json', 'colors.json', 'scene.json', 'categories.json'].map((f) => fetch(f).then((r) => r.json())));
const REPO = THEIRS.replace('raw.githubusercontent.com', 'github.com').replace(/([0-9a-f]{40})\/$/, 'tree/$1/');
for (const p of ours) { p.row = ours.indexOf(p); p.maker = p.by ?? 'Flag texture packs'; p.tones = colors[p.id]; }
for (const p of theirs) p.link = REPO + p.id.slice(1);
/* one of ours, then packs by others, so that both are seen at once */
let packs = []; for (let i = 0; i < Math.max(ours.length, theirs.length); i++) packs.push(...ours.slice(i, i + 1), ...theirs.slice(i, i + 1));
const byId = new Map(packs.map((p) => [p.id, p])), MINE = 'mine'; /* the pack painted on this page */
let own = null;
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
function stars() { for (const [id, c] of cards) star(c.querySelector('.star'), id, byId.get(id).name); star($('like'), mixText(look), $('name').textContent); $('like').hidden = look.includes(MINE); $('only').hidden = liked.packs.size < 2; if (liked.packs.size < 2) $('only-liked').checked = false; }
const nameOf = (id) => (id === MINE ? 'Your colors' : byId.get(id).name);

/* ---------- pictures: each is loaded once; a pack that cannot be loaded is taken off the page ---------- */
const loaded = new Map();
function picture(id, file) {
  if (id === MINE) return Promise.resolve(own[file]);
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
    if (kept.key !== key || parts.includes(MINE)) { const from = await Promise.all(parts.map((id) => picture(id, 'tiles'))); kept.tiles = layTiles(from); kept.key = key; }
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

const known = (ids) => ids.map((id) => (id === MINE ? own && MINE : byId.has(id) && id) || START);
/* shows a mix. back: this is Undo, so nothing is added to the list for it */
async function wear(ids, { back = false, newMap = false, start = false } = {}) {
  const n = ++asked, was = look; let s;
  try { s = await sheets(ids); } catch { if (n !== asked) return; if (start) return wear(same(START), { start }); $('mix-said').textContent = $('about').textContent = 'A picture of that pack could not be loaded, so the pack was taken off this page.'; return; }
  if (n !== asked) return;
  if (!back && !start && !newMap && ids.join() !== was.join()) { past.push(was); if (past.length > 100) past.shift(); }
  look = ids;
  if (!field || newMap) { field = new Field(maps[map], s); cx = field.ball.x; cy = field.ball.y; size(true); } else field.wear(s);
  tell(s); if (!start) history.replaceState(null, '', look.includes(MINE) ? location.pathname : mixed() ? `#mix=${mixText(look)}` : `#${look[0]}`);
  document.body.dataset.ready = mixText(look);
}
const mixed = () => look.some((id) => id !== look[0]);
const by = (p) => (p.link ? `${p.name} by ${p.maker}` : p.name);
/* the words and small pictures that say what is on */
function tell(s) {
  const one = !mixed(), p = byId.get(look[0]), from = [...new Set(look)];
  $('name').textContent = one ? nameOf(look[0]) : 'Your mix';
  $('about').textContent = !one ? `From ${from.length} packs: ${from.map(nameOf).join(', ')}.` : !p ? 'Your own colors.' : p.link ? `By ${p.maker}.` : p.about;
  $('wear').hidden = look.includes(MINE); $('undo').disabled = !past.length;
  $('mix-name').textContent = one ? nameOf(look[0]) : 'What is in your mix'; $('mix-about').textContent = one ? 'All pieces are from one pack. Press a piece on the field above to take it from another.' : '';
  $('mix-said').textContent = ''; stars(); setup();
  $('parts').replaceChildren(...(one ? [] : from).map((id) => {
    const li = document.createElement('li'), o = byId.get(id); li.append(nameOf(id));
    if (o?.link) { li.append(' by '); add(li, 'a', { href: o.link, target: '_blank', rel: 'noopener', textContent: o.maker }); }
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
    add(b, 'span', { textContent: p.name }); add(b, 'span', { className: 'by', textContent: p.link ? p.maker : 'ours' });
    b.fill = async () => {
      try {
        if (p.link) return small(c, i, part.files ? { [part.files[0]]: await picture(p.id, part.files[0]) } : { tiles: await picture(p.id, 'tiles') }, { tiles: under });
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
const surprise = () => surpriseMix(packs, $('only-liked').checked ? packs.filter((p) => liked.packs.has(p.id)) : packs);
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
for (const p of packs) {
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
const makers = new Map(); for (const p of packs) makers.set(p.maker, (makers.get(p.maker) ?? 0) + 1);
for (const [m, n] of [...makers].sort((a, b) => a[0].replace(/^_/, '').localeCompare(b[0].replace(/^_/, ''), 'en', { sensitivity: 'base' }))) add($('maker'), 'option', { value: m, textContent: `${m} (${n})` });
function sift() {
  const w = $('find').value, m = $('maker').value, ok = (p, k, t) => inKind(p, k) && (t === 'all' || p.tags.includes(t)) && (!m || p.maker === m) && fits(p, w); let n = 0;
  /* in a category, the packs whose main category it is come first */
  if (kind !== placed) { placed = kind; $('cards').append(...packs.map((p, i) => [p.in[0] === kind ? i : i + 1e4, cards.get(p.id)]).sort((x, y) => x[0] - y[0]).map(([, c]) => c)); }
  for (const p of packs) { const yes = ok(p, kind, tag); cards.get(p.id).hidden = !yes; n += yes; }
  const mixes = kind === 'liked' && tag === 'all' && !m && !w ? liked.mixes.length : 0; $('saved').hidden = !mixes;
  $('none').hidden = n + mixes > 0; $('none').textContent = kind === 'liked' && !liked.packs.size && !liked.mixes.length ? 'No favorites yet. Press the star on a pack, or beside the name of your mix.' : 'No pack fits. Try another word or look.';
  const row = (box, list, now, many, set) => $(box).replaceChildren(...list.map(([id, words], i) => { const b = Object.assign(document.createElement('button'), { textContent: `${words} (${packs.filter((p) => many(p, id)).length + (id === 'liked' ? liked.mixes.length : 0)})`, onclick: () => { set(id); sift(); $(box).children[i].focus(); } }); b.setAttribute('aria-pressed', String(id === now)); return b; }));
  row('kinds', KINDS.map((k) => [k.id, k.name]), kind, (p, id) => ok(p, id, tag), (id) => { kind = id; });
  row('tags', Object.entries(TAGS), tag, (p, id) => ok(p, kind, id), (id) => { tag = id; });
}
for (const k of [KINDS[1], KINDS[0], ...categories]) add($('picker-kind'), 'option', { value: k.id, textContent: k.name });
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
$('find').oninput = $('maker').onchange = sift; savedMixes(); sift();
/* a pack whose pictures do not load is not shown at all */
function drop(id) {
  if (!byId.has(id)) return; byId.delete(id); packs = packs.filter((p) => p.id !== id); cards.get(id)?.remove(); cards.delete(id); thumbs.get(id)?.remove(); thumbs.delete(id);
  past = past.filter((ids) => !ids.includes(id)); liked.mixes = liked.mixes.filter((m) => !m.split('.').includes(id)); savedMixes(); sift();
}

/* ---------- the browser script: it holds what is on, the favorites and the saved mixes, for this page and for the game ---------- */
const GAME = 'https://tagpro.koalabeast.com/textures/', script = { version: '', on: '' }, WISH = 'flag-packs-wish', TRY = 'flag-packs-try';
const note = (key, value) => { try { if (value === undefined) return sessionStorage.getItem(key) ?? ''; if (value) sessionStorage.setItem(key, value); else sessionStorage.removeItem(key); } catch { /* then the wish is forgotten */ } return ''; };
const ask = (what, value = '') => window.postMessage({ flagPacks: 'page', ask: what, value }, location.origin);
addEventListener('message', (e) => {
  if (e.source !== window || e.data?.flagPacks !== 'script') return; let s; try { s = JSON.parse(e.data.state); } catch { return; }
  const start = !script.version; script.version = s.version; script.on = s.on;
  /* the first time, what this browser kept without the script goes into it; from then on the script's list counts */
  if (start && (!s.liked.sent || !liked.sent) && (liked.packs.size || liked.mixes.length)) { for (const id of s.liked.packs) if (byId.has(id)) liked.packs.add(id); liked.mixes = [...new Set([...liked.mixes, ...s.liked.mixes])]; keepLiked(); }
  else { liked.packs = new Set(s.liked.packs.filter((id) => byId.has(id))); liked.mixes = s.liked.mixes.filter((m) => readMix(m)?.every((id) => byId.has(id))); liked.sent = true; keepLiked(false); }
  const wish = note(WISH); if (wish) { note(WISH, null); if (readMix(wish)) { wear(readMix(wish)); $('wish').hidden = false; $('wish').textContent = 'The script is there. Now press Put it on.'; } } note(TRY, null);
  setup(); stars(); savedMixes(); sift();
});
const isNew = (v) => { const [a, b] = v.split('.').map(Number); return a > 1 || (a === 1 && b >= 3); };
function setup() {
  const old = document.documentElement.dataset.packScript ?? '', ready = !!script.version && isNew(script.version); $('setup').dataset.state = ready ? 'ready' : 'none'; $('steps').hidden = ready; $('ready').hidden = !ready;
  if (ready) { const ids = script.on ? readMix(script.on) : null, there = ids?.every((id) => byId.has(id)); $('on-now').textContent = there ? `${ids.every((id) => id === ids[0]) ? nameOf(ids[0]) : 'Your mix'} is on. You see it from your next game.` : 'Your own textures of the game are on.'; $('back').hidden = !script.on; }
  else if (old) $('setup-title').textContent = 'Install the new version of the script once';
  $('wear').textContent = ready && script.on === mixText(look) ? 'Put it on again' : 'Put it on';
}
$('back').onclick = () => { ask('back'); open(GAME, '_blank'); };
$('get').href = /firefox/i.test(navigator.userAgent) ? 'https://addons.mozilla.org/firefox/addon/violentmonkey/' : 'https://www.tampermonkey.net/'; $('allow').hidden = /firefox/i.test(navigator.userAgent);
/* back from installing: the script starts with the page, so the page loads itself once more */
$('install').onclick = () => note(TRY, 'yes');
const again = () => { if (note(TRY) === 'yes' && !script.version && document.visibilityState === 'visible') { note(TRY, 'looked'); location.reload(); } };
addEventListener('focus', () => setTimeout(again, 400)); document.addEventListener('visibilitychange', () => setTimeout(again, 400));
$('check').onclick = () => { note(TRY, 'looked'); location.reload(); };
function putOn(ids) {
  if (ids.includes(MINE)) return;
  /* the game's own textures page saves the pack: there the script fills in the nine boxes and presses Import Textures. Only what is saved there is sure to be seen in a game */
  if (script.version && isNew(script.version)) { const name = ids.every((id) => id === ids[0]) ? nameOf(ids[0]) : 'Your mix'; $('on-now').textContent = `${name} is being saved on the game's textures page, in the other tab.`; if (!open(`${GAME}#mix=${mixText(ids)}`, '_blank')) { $('on-now').textContent = 'Your browser stopped the other tab. Allow this page to open it, then press Put it on again.'; $('setup').scrollIntoView({ block: 'center' }); } return; }
  note(WISH, mixText(ids)); $('wish').hidden = false; $('wish').textContent = `${ids.every((id) => id === ids[0]) ? nameOf(ids[0]) : 'Your mix'} goes on as soon as the script is there.`;
  $('setup').scrollIntoView({ block: 'center', behavior: calm.matches ? 'auto' : 'smooth' });
}
$('copy').onclick = async () => {
  if (look.includes(MINE)) { $('copied').textContent = 'Download the pictures below and put them on a site that hosts pictures.'; return; }
  const at = mixAddresses(HERE, look), text = at.join('\n'); if (at[0].includes('#')) { $('copied').textContent = 'The tiles of a mix have no address of their own. Download the pictures below and put them on a site that hosts pictures.'; return; }
  try { await navigator.clipboard.writeText(text); $('copied').textContent = 'Copied: tiles, three boosts, three portals, splats, gravity well, in the order of the boxes on the game\'s textures page.'; } catch { $('copied').textContent = text; }
};
$('wear').onclick = () => putOn(look); ask('state'); setup(); if (note(TRY) === 'looked') $('missing').hidden = false;

/* ---------- the link and the file ---------- */
$('link').onclick = async () => {
  if (look.includes(MINE)) { $('mix-said').textContent = 'Colors you painted yourself do not fit into a link. Download the pictures instead.'; return; }
  const words = HERE + (mixed() ? `#mix=${mixText(look)}` : `#${look[0]}`);
  try { await navigator.clipboard.writeText(words); $('mix-said').textContent = 'Copied. Whoever opens the link sees this field with the same pieces.'; } catch { $('mix-said').textContent = words; }
};
const png = async (p) => { let c = p; if (!c.toBlob) { c = Object.assign(document.createElement('canvas'), { width: p.width, height: p.height }); c.getContext('2d').drawImage(p, 0, 0); } return new Uint8Array(await (await new Promise((ok) => c.toBlob(ok, 'image/png'))).arrayBuffer()); };
function save(files, name) { const a = add(document.body, 'a', { href: URL.createObjectURL(new Blob([zip(files)], { type: 'application/zip' })), download: name }); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
/* who made what, for the file */
function makersText(ids) {
  const lines = PARTS.map((q, i) => { const p = byId.get(ids[i]); return `${q.name}: ${ids[i] === MINE ? `your own colors on ${nameOf($('base').value)}, Flag texture packs` : `${p.name} by ${p.maker}`}`; });
  const used = [...new Set(ids)].map((id) => byId.get(id)).filter(Boolean);
  return ['Who made the pieces in these pictures', '', ...lines, '', 'Where they come from', '', ...used.map((p) => `${p.name}: ${p.link ?? `${HERE}#${p.id}`}`), '',
    ...(used.some((p) => !p.link) || ids.includes(MINE) ? ['The packs of Flag texture packs are free to use under CC BY 4.0: name "Flag texture packs", link to the page and say what you changed.'] : []),
    ...(used.some((p) => p.link) ? ['The other packs belong to their makers. Ask them before you use their pictures for anything but your own game.'] : []), ''].join('\r\n');
}
const download = async (said) => {
  const ids = [...look], s = await sheets(ids), dir = ids.every((id) => id === MINE) ? 'my-pack' : 'my-mix';
  save([...await Promise.all(FILES.map(async (f) => [`${dir}/${f}.png`, await png(s[f])])), [`${dir}/makers.txt`, new TextEncoder().encode(makersText(ids))]], `${dir}.zip`);
  said.textContent = `Saved as ${dir}.zip: nine pictures and a text file that names each maker.`;
};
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
addEventListener('hashchange', () => { if (location.hash !== '#paint') wear(fromLink()); });
await wear(look, { start: true }); requestAnimationFrame(loop);
