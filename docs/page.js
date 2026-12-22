/* The gallery. It builds itself from packs.json: a new pack there is a new card here. */
import { Field, FILES } from './field.js';
import { recolor, zip } from './paint.js';
const $ = (id) => document.getElementById(id), GAME = 'https://tagpro.koalabeast.com/textures/';
const [{ packs }, maps] = await Promise.all(['packs.json', 'maps.json'].map((f) => fetch(f).then((r) => r.json())));
const loaded = new Map();
/* the nine pictures of a pack, loaded once */
function sheets(id) {
  if (!loaded.has(id)) loaded.set(id, Promise.all(FILES.map(async (f) => { const i = new Image(); i.src = `packs/${id}/${f}.png`; await i.decode(); return [f, i]; })).then(Object.fromEntries));
  return loaded.get(id);
}
let now = Math.max(0, packs.findIndex((p) => p.id === location.hash.slice(1))), own = null, map = 0, field = null, asked = 0;
if (!location.hash) now = Math.max(0, packs.findIndex((p) => p.id === 'waffle'));

/* ---------- the field on top ---------- */
const canvas = $('field'), g = canvas.getContext('2d'), calm = matchMedia('(prefers-reduced-motion: reduce)');
let W = 0, H = 0, S = 40, whole = false, down = 0, cx = 0, cy = 0, before = 0, seen = true;
function size() { const d = Math.min(2, devicePixelRatio || 1); W = canvas.width = Math.round(canvas.clientWidth * d); H = canvas.height = Math.round(canvas.clientHeight * d); 
  if (!field) return;
  /* the whole map between the title and the buttons; on a small screen the camera follows the ball instead */
  const top = 100 * d, bottom = 128 * d, fit = Math.min((W - 32 * d) / field.w, (H - top - bottom) / field.h);
  whole = fit >= 15 * d; S = whole ? Math.min(fit, 56 * d) : 34 * d; down = whole ? (bottom - top) / 2 / S : 0; frame(before, true);
}
new ResizeObserver(size).observe(canvas);
new IntersectionObserver(([e]) => { seen = e.isIntersecting; }).observe(canvas);
/* the camera follows the ball and shows no more than needed of what lies outside the map */
const keep = (at, all, view) => (all <= view ? all / 2 : Math.max(view / 2, Math.min(all - view / 2, at)));
function frame(t, still = false) {
  const dt = Math.min(0.05, (t - before) / 1000 || 0); before = t;
  if (!still) for (let left = calm.matches && field.self ? 0 : dt; left > 0; left -= 1 / 120) field.step(Math.min(left, 1 / 120));
  const x = whole ? field.w / 2 : keep(field.ball.x, field.w, W / S), y = whole ? field.h / 2 + down : keep(field.ball.y, field.h, H / S), k = still ? 1 : 1 - Math.exp(-dt * 6);
  cx += (x - cx) * k; cy += (y - cy) * k; field.paint(g, W, H, S, cx, cy);
}
function loop(t) { if (seen && field && !document.hidden) frame(t); else before = t; requestAnimationFrame(loop); }
async function show(i, more = {}) {
  const n = ++asked, p = packs[(i + packs.length) % packs.length], s = own ?? await sheets(p.id); if (n !== asked) return;
  now = packs.indexOf(p);
  if (!field || more.map) { field = new Field(maps[map], s); cx = field.ball.x; cy = field.ball.y; size(); } else field.wear(s);
  $('name').textContent = own ? 'Your pack' : p.name; $('about').textContent = own ? 'Your own colors.' : p.about; $('wear').hidden = !!own;
  for (const [id, c] of cards) { c.classList.toggle('on', !own && id === p.id); }
  if (!own && more.link !== false) history.replaceState(null, '', `#${p.id}`);
  document.body.dataset.ready = own ? 'own' : p.id;
}
const pick = (i, more) => { own = null; return show(i, more); };
$('prev').onclick = () => pick(now - 1); $('next').onclick = () => pick(now + 1); $('map').onclick = () => { map = (map + 1) % maps.length; show(now, { map: true }); };
const KEYS = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'KeyW', 'KeyA', 'KeyS', 'KeyD'];
addEventListener('keydown', (e) => { if (!KEYS.includes(e.code) || !field || !seen || e.ctrlKey || e.metaKey || e.altKey || /INPUT|SELECT/.test(document.activeElement.tagName) || $('how').open) return; e.preventDefault(); field.self = false; field.keys.add(e.code); });
addEventListener('keyup', (e) => field?.keys.delete(e.code)); addEventListener('blur', () => field?.keys.clear());
const aim = (e) => { const r = canvas.getBoundingClientRect(); field.self = false; field.aim = [cx + ((e.clientX - r.left) * W / r.width - W / 2) / S, cy + ((e.clientY - r.top) * H / r.height - H / 2) / S]; };
canvas.onpointerdown = (e) => { if (field) { canvas.setPointerCapture(e.pointerId); aim(e); } }; canvas.onpointermove = (e) => { if (field?.aim) aim(e); };
canvas.onpointerup = canvas.onpointercancel = () => { if (field) field.aim = null; };

/* ---------- the cards ---------- */
const cards = new Map(), add = (to, tag, more = {}) => to.appendChild(Object.assign(document.createElement(tag), more));
const TAGS = { all: 'All', day: 'Light', dark: 'Dark', pixel: 'Pixel art', nature: 'Nature' };
packs.forEach((p, i) => {
  const c = add($('cards'), 'article', { className: 'card' }), look = add(c, 'button', { className: 'look' }); look.setAttribute('aria-label', `Try ${p.name} above`);
  add(look, 'img', { src: `previews/${p.id}.webp`, alt: '', loading: 'lazy', width: 640, height: 400 });
  const d = add(c, 'div'); add(d, 'strong', { textContent: p.name }); add(d, 'p', { textContent: p.about });
  add(d, 'button', { textContent: 'Put it on', className: 'main', onclick: () => { pick(i); wear(p); } }).setAttribute('aria-label', `Put ${p.name} on`);
  look.onclick = () => { pick(i); canvas.scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth' }); };
  cards.set(p.id, c); add($('base'), 'option', { value: p.id, textContent: p.name });
});
for (const [t, words] of Object.entries(TAGS)) {
  const many = packs.filter((p) => t === 'all' || p.tags.includes(t)); if (!many.length) continue;
  const b = add($('tags'), 'button', { textContent: `${words} (${many.length})` }); b.setAttribute('aria-pressed', String(t === 'all'));
  b.onclick = () => { for (const o of $('tags').children) o.setAttribute('aria-pressed', String(o === b)); for (const p of packs) cards.get(p.id).hidden = !many.includes(p); };
}

/* ---------- putting a pack on ---------- */
function wear(p) {
  /* the script leaves this mark on the page */
  if (document.documentElement.dataset.packScript) { open(`${GAME}#pack=${p.id}`, 'pack'); return; }
  $('how-name').textContent = p.name; $('copied').textContent = '';
  $('copy').onclick = async () => {
    const words = FILES.map((f) => new URL(`packs/${p.id}/${f}.png`, location.href.split('#')[0]).href).join('\n');
    try { await navigator.clipboard.writeText(words); $('copied').textContent = 'Copied: tiles, three boosts, three portals, splats, gravity well, in the order of the boxes.'; } catch { $('copied').textContent = words; }
  };
  $('how').showModal();
}
$('wear').onclick = () => wear(packs[now]); $('again').onclick = () => location.reload();

/* ---------- your own colors ---------- */
const color = (id) => $(`c-${id}`).value, chosen = () => ({ wall: color('wall'), floor: color('floor'), red: color('red'), blue: color('blue') });
const light = (h) => { const [r, b, c] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); return 0.21 * r + 0.72 * b + 0.07 * c; };
async function paint() {
  const from = await sheets($('base').value), c = chosen(); own = recolor(from, c); await show(now);
  $('said').textContent = Math.abs(light(c.wall) - light(c.floor)) < 28 ? 'Walls and floor are almost equally bright. Make one lighter, so that everybody sees the walls.' : 'You see it on the field at the top.';
}
for (const id of ['c-wall', 'c-floor', 'c-red', 'c-blue', 'base']) $(id).addEventListener('input', paint);
$('lucky').onclick = () => {
  const hsl = (h, s, l) => { const f = (n) => { const k = (n + h / 30) % 12; return Math.round(255 * (l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, '0'); }; return `#${f(0)}${f(8)}${f(4)}`; };
  const h = Math.random() * 360, dark = Math.random() < 0.6; $('c-wall').value = hsl(h, 0.35, dark ? 0.6 : 0.42); $('c-floor').value = hsl((h + 150 + Math.random() * 60) % 360, 0.18, dark ? 0.14 : 0.88);
  $('base').selectedIndex = Math.floor(Math.random() * packs.length); paint();
};
$('save').onclick = async () => {
  if (!own) await paint();
  const files = await Promise.all(FILES.map(async (f) => [`my-pack/${f}.png`, new Uint8Array(await (await new Promise((ok) => own[f].toBlob(ok, 'image/png'))).arrayBuffer())]));
  const a = add(document.body, 'a', { href: URL.createObjectURL(new Blob([zip(files)], { type: 'application/zip' })), download: 'my-pack.zip' }); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  $('said').textContent = 'Your pack is in my-pack.zip: nine pictures. Send it in below, or paint on.';
};
await show(now, { link: false }); requestAnimationFrame(loop);
