/* Lays a mix of packs together. The gallery and the browser script use the same lines: tools/build.py copies all of this into the script. */
/* >>> shared */
/* the pieces of a mix, in the order of the names in its link. cells: column and row in tiles.png. The order never changes, or old links break */
const PARTS = [
  { k: 'walls', name: 'Walls' },
  { k: 'floor', name: 'Floor', cells: [[13, 4]] },
  { k: 'team', name: 'Team tiles', cells: [[14, 4], [15, 4], [13, 5], [14, 5], [15, 5]] },
  { k: 'gates', name: 'Gates', cells: [[12, 3], [13, 3], [14, 3], [15, 3]] },
  { k: 'button', name: 'Buttons', cells: [[13, 6]] },
  { k: 'bomb', name: 'Bombs', cells: [[12, 1], [12, 2]] },
  { k: 'spike', name: 'Spikes', cells: [[12, 0], [13, 0]] },
  { k: 'power', name: 'Power-ups', cells: [[12, 4], [12, 5], [12, 6], [12, 7], [12, 8]] },
  { k: 'flags', name: 'Flags', cells: [[13, 1], [14, 1], [15, 1], [13, 2], [14, 2], [15, 2], [14, 6], [15, 6], [14, 7], [15, 7], [14, 8], [15, 8]] },
  { k: 'balls', name: 'Balls', cells: [[14, 0], [15, 0], [12, 9], [13, 9], [12, 10], [13, 10]] },
  { k: 'pads', name: 'Boosts', files: ['speedpad', 'speedpadred', 'speedpadblue'] },
  { k: 'portals', name: 'Portals', files: ['portal', 'portalred', 'portalblue', 'gravitywell'] },
  { k: 'splats', name: 'Splats', files: ['splats'] },
];
const IN_TILES = 10; /* the first ten lie in the tiles picture */
/* packs by other makers stay where they are: in their public repository, at one fixed state. Their names begin with _ in a link */
const THEIRS = 'https://raw.githubusercontent.com/TagPro-gg/tagpro-texture-packs/0ceb185cf4e2f404982ae79c9743f97983762ac4/';
/* only these of them have a gravity well; the others get the first one */
const WELLS = ['classic', 'briochedeluxe', 'celeste', 'flat', 'grace', 'sniperpack', 'sparkle', 'turbo'];
const pictureAt = (base, id, file) => (id[0] !== '_' ? `${base}packs/${id}/${file}.png` : `${THEIRS}${file === 'gravitywell' && !WELLS.includes(id.slice(1)) ? 'classic' : id.slice(1)}/${file}.png`);
/* a mix as text: a pack for each piece. One pack for all is written once */
const mixText = (ids) => (ids.every((id) => id === ids[0]) ? ids[0] : ids.join('.'));
function readMix(text, many = PARTS.length) {
  const ids = String(text).split('.'); if (ids.length === 1) while (ids.length < many) ids.push(ids[0]);
  return ids.length === many && ids.every((id) => /^_?[a-z0-9][a-z0-9-]{1,39}$/.test(id)) ? ids : null;
}
/* the nine addresses of a mix. A tiles picture out of several packs has no address of its own: it gets the address of the walls' pack with the
   mix behind the #. The script lays it together when a game opens; without the script the game shows the walls' pack */
function mixAddresses(base, ids) {
  const tiles = ids.slice(0, IN_TILES), at = { tiles: pictureAt(base, ids[0], 'tiles') + (tiles.every((id) => id === ids[0]) ? '' : `#mix=${tiles.join('.')}`) };
  PARTS.slice(IN_TILES).forEach((p, i) => p.files.forEach((f) => { at[f] = pictureAt(base, ids[IN_TILES + i], f); }));
  return ['tiles', 'speedpad', 'speedpadred', 'speedpadblue', 'portal', 'portalred', 'portalblue', 'splats', 'gravitywell'].map((f) => at[f]);
}
/* wall pieces with an open half: column, row, corner of the tile and shape, in base 36. Some packs paint their own floor there and behind their gates */
const SLOPES = 'mg01 ak09 dk17 1g13 3d29 dh21 ah33 kd37 ce09 be17 9b29 9c13 b521 c533 eb37 ec01 gh37 8a09 4001 hg17 6g09 j013 7h29 fa17 fd21 ji13 df29 ij33 5j21 af37 8d33 4i01 mj37 lk17 cg01 bg13 1j29 2k09 nh21 ni17 gd33 fe13 bl29 cl37 7d21 8e01 0h33 0i09 kl37 hc13 3l29 6c01 9f21 8809 ef33 f817'.split(' ').map((s) => [...s].map((c) => parseInt(c, 36)));
const paper = (w, h) => { const c = Object.assign(document.createElement('canvas'), { width: w, height: h }); return [c, c.getContext('2d', { willReadFrequently: true })]; };
/* a tiles picture with the pack's own floor taken out of those places, so that another floor shows there without a seam */
function withoutFloor(picture) {
  const [c, g] = paper(640, 440); g.drawImage(picture, 0, 0); const im = g.getImageData(0, 0, 640, 440), a = im.data, gone = [];
  const check = (x, y, u, v) => { const i = (y * 640 + x) * 4, f = ((160 + v) * 640 + 520 + u) * 4; if (a[i + 3] > 250 && a[f + 3] > 250 && [0, 1, 2].every((n) => Math.abs(a[i + n] - a[f + n]) <= 14)) gone.push(i + 3); };
  for (const [q, r, k, shape] of SLOPES) for (let y = 0; y < 20; y++) for (let x = 0; x < 20; x++) {
    const u = x + (k === 1 || k === 2 ? 20 : 0), v = y + (k > 1 ? 20 : 0), s = u + v + 1;
    if (shape === 7 ? s > 40 : shape === 3 ? s < 40 : shape === 9 ? v > u : u > v) check(q * 20 + x, r * 20 + y, u, v);
  }
  for (let n = 0; n < 4; n++) for (let y = 0; y < 40; y++) for (let x = 0; x < 40; x++) check(480 + n * 40 + x, 120 + y, x, y);
  /* a few packs paint their floor round a bomb or a button: there it goes away from the edge inwards, up to the piece itself */
  for (const { k, cells } of PARTS) if (['button', 'bomb', 'spike', 'power', 'flags'].includes(k)) for (const [c, r] of cells) {
    const alpha = (x, y) => a[((r * 40 + y) * 640 + c * 40 + x) * 4 + 3]; if (![[0, 0], [39, 0], [0, 39], [39, 39]].every(([x, y]) => alpha(x, y) > 250)) continue;
    const next = [], met = new Set(); for (let n = 0; n < 40; n++) next.push([n, 0], [n, 39], [0, n], [39, n]);
    while (next.length) {
      const [x, y] = next.pop(); if (x < 0 || y < 0 || x > 39 || y > 39 || met.has(y * 40 + x)) continue; met.add(y * 40 + x);
      const many = gone.length; check(c * 40 + x, r * 40 + y, x, y); if (gone.length > many) next.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
    }
  }
  for (const i of gone) a[i] = 0;
  g.putImageData(im, 0, 0); return c;
}
/* pictures: the tiles pictures of the ten packs, in the order of PARTS */
function layTiles(pictures) {
  const [c, g] = paper(640, 440), floor = pictures[1], done = new Map();
  const clean = (p) => { if (!done.has(p)) done.set(p, withoutFloor(p)); return done.get(p); };
  PARTS.slice(0, IN_TILES).forEach((p, i) => {
    const from = ['floor', 'team', 'balls'].includes(p.k) ? pictures[i] : clean(pictures[i]);
    if (i === 0) g.drawImage(from, 0, 0, 480, 440, 0, 0, 480, 440);
    else for (const [x, y] of p.cells) {
      if (p.k === 'gates') g.drawImage(floor, 520, 160, 40, 40, x * 40, y * 40, 40, 40);
      g.drawImage(from, x * 40, y * 40, 40, 40, x * 40, y * 40, 40, 40);
    }
  });
  return c;
}
/* a picture another page may read */
const getPicture = (src) => new Promise((ok, no) => { const i = new Image(); i.crossOrigin = 'anonymous'; i.referrerPolicy = 'no-referrer'; i.onload = () => ok(i); i.onerror = () => no(new Error(src)); i.src = src; });
/* "Surprise me": a floor, then walls and pieces whose colors suit it and can be told from it. Every pack has id, tags and tones */
const rgb = (h) => [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)), bright = ([r, b, c]) => 0.21 * r + 0.72 * b + 0.07 * c;
function hue([r, q, b]) { const hi = Math.max(r, q, b), d = hi - Math.min(r, q, b); return { much: hi ? d / hi : 0, h: !d ? 0 : 60 * (hi === r ? ((q - b) / d + 6) % 6 : hi === q ? (b - r) / d + 2 : (r - q) / d + 4) }; }
/* 0: the colors suit each other; near 1: they do not. Gray suits all; else neighbors and opposites on the color wheel */
function clash(a, b) { const p = hue(a), q = hue(b); if (p.much < 0.14 || q.much < 0.14) return 0.12; const d = Math.abs(((p.h - q.h + 540) % 360) - 180); return Math.min(d / 60, Math.abs(d - 180) / 40, 1); }
const far = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
/* their boosts or portals bring a piece of their own floor along, so they are only taken by hand */
const OWN_FLOOR = ['_musclescupgradients', '_mltplive', '_isometric', '_briochelight', '_purple'];
function surpriseMix(packs, pool) {
  const some = (list) => list[Math.floor(Math.random() * list.length)], tone = (p, i) => rgb(p.tones[i]), kind = (p) => (p.tags.includes('neon') ? 'neon' : p.tags.includes('painted') ? 'painted' : 'flat');
  const best = (score, not = []) => { const free = pool.filter((p) => !not.includes(p)), l = (free.length ? free : pool).map((p) => [score(p), p]).sort((a, b) => a[0] - b[0]); return some(l.slice(0, Math.min(9, Math.ceil(l.length / 3))))[1]; };
  const floor = some(pool), f = tone(floor, 1), style = (p) => (kind(p) === kind(floor) ? 0 : 0.35);
  const dark = bright(f) < 115, apart = (c, need) => Math.max(0, need - far(c, f)) / 25;
  const walls = best((p) => clash(tone(p, 0), f) + Math.max(0, 38 - Math.abs(bright(tone(p, 0)) - bright(f))) / 12 + style(p) + Math.random() * 0.5, [floor]);
  const small = best((p) => clash(tone(p, 2), f) * 0.4 + apart(tone(p, 2), 90) + apart(tone(p, 3), 70) + style(p) + (p.tags.includes('dark') === dark ? 0 : 0.3) + Math.random() * 0.6, [floor, walls, ...packs.filter((p) => OWN_FLOOR.includes(p.id))]);
  const team = best((p) => apart(tone(p, 4), 110) + style(p) + (p.tags.includes('dark') === dark ? 0 : 0.4) + Math.random() * 0.8, [floor, walls, small]);
  /* team tiles and gates stay with the floor: they are painted on it */
  const from = { walls, floor, team: floor, gates: floor, button: small, bomb: small, spike: small, power: small, pads: small, portals: small, flags: team, balls: team, splats: team };
  return PARTS.map((p) => from[p.k].id);
}
/* <<< shared */
export { PARTS, IN_TILES, THEIRS, pictureAt, mixText, readMix, mixAddresses, layTiles, getPicture, surpriseMix, rgb, bright };
