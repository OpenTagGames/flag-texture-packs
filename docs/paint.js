/* Gives a pack other colors: the light and dark of the old pictures stays, the color is new. */
const parts = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const bright = (r, g, b) => 0.21 * r + 0.72 * g + 0.07 * b;
const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);

/* every pixel of a part gets the color, as much lighter or darker as it was against the middle of that part.
   vivid: only pixels with a strong color change, so that white and black lines stay */
function tint(d, width, x0, y0, w, h, color, vivid = false, flat = 1) {
  const at = []; let sum = 0;
  for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) {
    const i = (y * width + x) * 4, [r, g, b, a] = d.subarray(i, i + 4);
    if (a < 8 || (vivid && Math.max(r, g, b) - Math.min(r, g, b) < 45)) continue;
    at.push(i); sum += bright(r, g, b);
  }
  const mean = Math.max(12, sum / Math.max(1, at.length));
  for (const i of at) {
    const k = 1 + (bright(d[i], d[i + 1], d[i + 2]) / mean - 1) * flat, c = k <= 1 ? color.map((v) => v * k) : mix(color, [255, 255, 255], Math.min(1, (k - 1) * 0.6));
    d.set(c.map(Math.round), i);
  }
}
/* from: the nine pictures by name. Gives nine canvases */
export function recolor(from, hex) {
  const wall = parts(hex.wall), floor = parts(hex.floor), red = parts(hex.red), blue = parts(hex.blue), out = {};
  for (const [name, img] of Object.entries(from)) {
    const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
    const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0);
    const p = g.getImageData(0, 0, c.width, c.height), cell = (x, y, color, vivid, flat) => tint(p.data, c.width, x * 40, y * 40, 40, 40, color, vivid, flat);
    if (name === 'tiles') {
      tint(p.data, c.width, 0, 0, 480, 440, wall);
      cell(13, 4, floor, false, 0.8);
      cell(14, 4, mix(floor, red, 0.4), false, 0.8); cell(15, 4, mix(floor, blue, 0.4), false, 0.8);
      cell(14, 5, mix(floor, red, 0.7), false, 0.8); cell(15, 5, mix(floor, blue, 0.7), false, 0.8);
      for (const y of [0, 1, 2, 3]) { cell(14, y, red, true); cell(15, y, blue, true); }
    } else if (/red$/.test(name)) tint(p.data, c.width, 0, 0, c.width, c.height, red, true);
    else if (/blue$/.test(name)) tint(p.data, c.width, 0, 0, c.width, c.height, blue, true);
    else if (name === 'splats') { tint(p.data, c.width, 0, 0, c.width, 120, red, true); tint(p.data, c.width, 0, 120, c.width, 120, blue, true); }
    g.putImageData(p, 0, 0); out[name] = c;
  }
  return out;
}

const CRC = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? (n >>> 1) ^ 0xedb88320 : n >>> 1; return n; });
/* a zip file without packing, for pictures that are packed already. files: [[name, bytes], ...]. No date is written into it. */
export function zip(files) {
  const body = [], list = []; let at = 0;
  const le = (...v) => v.flatMap(([n, size]) => Array.from({ length: size }, (_, i) => (n >>> (8 * i)) & 255));
  for (const [name, data] of files) {
    let c = 0xffffffff; for (const b of data) c = CRC[(c ^ b) & 255] ^ (c >>> 8); c = (c ^ 0xffffffff) >>> 0;
    const n = new TextEncoder().encode(name), same = [[20, 2], [0, 2], [0, 2], [0, 2], [33, 2], [c, 4], [data.length, 4], [data.length, 4], [n.length, 2], [0, 2]];
    const head = Uint8Array.from([...le([0x04034b50, 4], ...same), ...n]);
    list.push(Uint8Array.from([...le([0x02014b50, 4], [20, 2], ...same, [0, 2], [0, 2], [0, 2], [0, 4], [at, 4]), ...n]));
    body.push(head, data); at += head.length + data.length;
  }
  const size = list.reduce((n, l) => n + l.length, 0), all = [...body, ...list, Uint8Array.from(le([0x06054b50, 4], [0, 2], [0, 2], [files.length, 2], [files.length, 2], [size, 4], [at, 4], [0, 2]))];
  const out = new Uint8Array(all.reduce((n, l) => n + l.length, 0)); let p = 0; for (const l of all) { out.set(l, p); p += l.length; } return out;
}
