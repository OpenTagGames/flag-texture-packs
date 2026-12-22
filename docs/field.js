/* A map drawn from the nine pictures of a pack, and one ball to roll on it.
   WALL_TABLE is the layout of the texture format: which wall pieces lie where in tiles.png. A key is the corner of a tile (1 top left, clockwise
   to 4 bottom left), then where the wall round that corner starts and ends, going clockwise from the right in eighths; d: a corner filled by a
   slanted wall. The value is the column and row of the piece in steps of 20 pixels. */
var WALL_TABLE = "310:21,15 410:22,15 110:22,16 210:21,16 310d:1,7 410d:2,7 210d:1,8 321:9,19 421:10,19 121:10,20 221:9,20 321d:3,5 421d:4,5 221d:3,6 332:13,19 432:14,19 132:14,20 232:13,20 332d:19,5 432d:20,5 132d:20,6 343:1,15 443:2,15 143:2,16 243:1,16 343d:21,7 443d:22,7 143d:22,8 354:3,13 454:4,13 154:4,14 254:3,14 454d:18,3 154d:18,4 254d:17,4 365:13,17 465:14,17 165:14,18 265:13,18 465d:22,3 165d:22,4 265d:21,4 376:9,17 476:10,17 176:10,18 276:9,18 376d:1,3 176d:2,4 276d:1,4 307:19,13 407:20,13 107:20,14 207:19,14 307d:5,3 107d:6,4 207d:5,4 320:3,15 420:4,15 220:3,16 320d:21,1 420d:22,1 220d:21,2 331:11,13 431:12,13 131:12,14 231:11,14 331d:11,1 431d:12,1 342:19,15 442:20,15 142:20,16 342d:1,1 442d:2,1 142d:2,2 353:9,11 453:10,11 153:10,12 253:9,12 453d:14,3 153d:14,4 464:8,19 164:8,20 264:7,20 464d:4,7 164d:4,8 264d:3,8 375:11,5 475:12,5 175:12,8 275:11,8 175d:12,6 275d:11,6 306:15,19 106:16,20 206:15,20 306d:19,7 106d:20,8 206d:19,8 317:13,11 417:14,11 117:14,12 217:13,12 317d:9,3 217d:9,4 327:15,17 427:16,17 101:8,10 227:15,18 327d:17,7 227d:17,8 330:17,15 430:18,15 112:4,0 230:17,16 330d:7,1 430d:8,1 341:5,15 441:6,15 141:6,16 223:19,0 341d:15,1 441d:16,1 352:7,17 452:8,17 152:8,18 234:15,10 452d:6,7 152d:6,8 345:15,13 463:20,17 163:20,18 263:19,18 463d:4,1 163d:4,2 356:13,15 474:18,19 174:18,20 274:17,20 174d:20,10 274d:19,10 305:5,19 467:10,15 105:6,20 205:5,20 105d:4,10 205d:3,10 316:3,17 470:8,13 116:4,18 216:3,18 316d:19,1 216d:19,2 337:21,19 437:22,19 102:0,14 237:21,20 337d:21,9 102d:0,0 340:17,21 440:18,21 113:12,16 213:11,16 340d:7,5 440d:16,5 351:1,19 451:2,19 151:2,20 224:23,14 224d:23,0 451d:2,9 335:23,17 462:0,11 162:0,10 235:23,18 462d:0,9 162d:0,12 346:23,15 473:16,13 173:16,14 273:15,14 346d:5,9 173d:18,6 357:11,21 457:12,21 104:12,10 204:11,10 104d:14,10 204d:9,10 315:7,13 460:0,15 115:8,14 215:7,14 460d:18,9 215d:5,6 326:23,11 471:0,17 171:0,18 226:23,10 326d:23,9 226d:23,12 347:19,21 447:20,21 103:18,12 203:17,12 347d:7,3 103d:8,2 350:3,21 450:4,21 114:6,12 214:5,12 214d:15,2 450d:16,3 325:9,15 461:8,7 161:8,8 225:9,16 225d:17,10 461d:16,9 336:15,7 472:14,15 172:14,16 236:15,8 336d:7,9 172d:6,10 300:11,11 400:12,11 100:12,12 200:11,12 300d:11,17 400d:12,17 100d:12,20 200d:11,20";
var WALLS = /* @__PURE__ */ new Map();
for (const e of WALL_TABLE.split(" ")) {
  const [k, v] = e.split(":");
  const [c, r] = v.split(",").map(Number);
  WALLS.set(k, c * 32 + r);
}
var FULL_QUARTERS = [1, 2, 3, 4].map((k) => WALLS.get(`${k}00`));
var quarterAt = (q) => [q >> 5, q & 31];
var CORNERS = {
  "#": [1, 1, 1, 1],
  "=": [1, 1, 1, 1],
  "~": [1, 1, 1, 1],
  "&": [1, 1, 1, 1],
  $: [1, 1, 1, 1],
  "1": [3, 0, 4, 2],
  /* ◣ */
  "7": [2, 3, 0, 4],
  /* ◤ */
  "9": [4, 2, 3, 0],
  /* ◥ */
  "3": [0, 4, 2, 3]
  /* ◢ */
};
var AROUND = [[0, 0], [-1, 0], [-1, -1], [0, -1]];
function wallQuarters(m) {
  const { w, h, grid } = m;
  const out = new Int16Array(w * h * 4).fill(-1);
  const corner = (x, y, k) => x < 0 || y < 0 || x >= w || y >= h ? 0 : CORNERS[grid[y][x]]?.[k] ?? 0;
  const v = [0, 0, 0, 0];
  const slot = new Array(8).fill(false);
  for (let py = 0; py <= h; py++) {
    for (let px = 0; px <= w; px++) {
      let any = false, full = true;
      for (let k = 0; k < 4; k++) {
        v[k] = corner(px + AROUND[k][0], py + AROUND[k][1], k);
        if (v[k]) any = true;
        if (v[k] !== 1 && v[k] !== 2) full = false;
      }
      if (!any) continue;
      for (let k = 0; k < 4; k++) {
        slot[k * 2] = v[k] === 1 || v[k] === 2 || v[k] === 4;
        slot[k * 2 + 1] = v[k] === 1 || v[k] === 2 || v[k] === 3;
      }
      for (let k = 0; k < 4; k++) {
        if (!v[k]) continue;
        const tx = px + AROUND[k][0], ty = py + AROUND[k][1];
        let span = "00";
        if (!full) {
          let s = slot[k * 2] ? k * 2 : k * 2 + 1;
          for (let n = 0; n < 8 && slot[(s + 7) % 8]; n++) s = (s + 7) % 8;
          let e = s;
          for (let n = 0; n < 8 && slot[e % 8]; n++) e++;
          span = `${s}${e % 8}`;
        }
        const key2 = `${k + 1}${span}`;
        const q = (v[k] === 2 ? WALLS.get(`${key2}d`) : void 0) ?? WALLS.get(key2);
        if (q !== void 0) out[(ty * w + tx) * 4 + k] = q;
      }
    }
  }
  return out;
}

var FILES = ["tiles", "speedpad", "speedpadred", "speedpadblue", "portal", "portalred", "portalblue", "splats", "gravitywell"];
var SOLID = "#";
var POLY = { "#": [[0, 0], [1, 0], [1, 1], [0, 1]], "1": [[0, 0], [1, 1], [0, 1]], "7": [[0, 0], [1, 0], [0, 1]], "9": [[0, 0], [1, 0], [1, 1]], "3": [[1, 0], [1, 1], [0, 1]] };
var FLOOR = { "(": [14, 4], ")": [15, 4], y: [13, 5], "[": [14, 5], "]": [15, 5] };
var cell = (g, s, c, r, x, y, n = 1) => g.drawImage(s.tiles, c * 40, r * 40, 40 * n, 40 * n, x * 40, y * 40, 40 * n, 40 * n);
function layer(m, s) {
  const w = m.rows[0].length, h = m.rows.length, c = document.createElement("canvas");
  c.width = w * 40;
  c.height = h * 40;
  const g = c.getContext("2d"), grid = m.rows.map((r) => [...r]), q = wallQuarters({ grid, w, h });
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const ch = grid[y][x];
    if (ch === " " || ch === SOLID) continue;
    const f = FLOOR[ch] ?? [13, 4];
    cell(g, s, f[0], f[1], x, y);
    if (ch === "*") cell(g, s, 12, 0, x, y);
  }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const ch = grid[y][x], p = POLY[ch];
    if (!p) continue;
    for (let k = 0; k < 4; k++) {
      const ox = k === 1 || k === 2 ? 20 : 0, oy = k > 1 ? 20 : 0, v = q[(y * w + x) * 4 + k];
      if (v < 0 && { "1": 1, "7": 2, "9": 3, "3": 0 }[ch] === k) continue;
      if (v < 0 && ch !== SOLID) {
        g.save();
        g.beginPath();
        p.forEach(([a2, b2]) => g.lineTo((x + a2) * 40, (y + b2) * 40));
        g.closePath();
        g.clip();
      }
      const [a, b] = quarterAt(v < 0 ? FULL_QUARTERS[k] : v);
      g.drawImage(s.tiles, a * 20, b * 20, 20, 20, x * 40 + ox, y * 40 + oy, 20, 20);
      if (v < 0 && ch !== SOLID) g.restore();
    }
  }
  return c;
}
var R = 19 / 40;
var key = (x, y) => `${x},${y}`;
var Field = class {
  constructor(m, s) {
    this.m = m;
    this.s = s;
    this.w = m.rows[0].length;
    this.h = m.rows.length;
    this.still = layer(m, s);
    let n = 0;
    m.rows.forEach((r, y) => [...r].forEach((c, x) => {
      if (c === "g") this.gates.set(key(x, y), m.gates[key(x, y)] ?? "off");
      if (c === "p") this.pu.set(key(x, y), n++ % 3);
    }));
    this.ball = this.born(1);
  }
  m;
  s;
  w;
  h;
  used = /* @__PURE__ */ new Map();
  gates = /* @__PURE__ */ new Map();
  marks = [];
  ball;
  t = 0;
  still;
  keys = /* @__PURE__ */ new Set();
  aim = null;
  self = true;
  path = [];
  goal = 0;
  last = 0;
  pu = /* @__PURE__ */ new Map();
  blast = 0;
  bx = 0;
  by = 0;
  wear(s) {
    this.s = s;
    this.still = layer(this.m, s);
  }
  at(x, y) {
    return this.m.rows[y]?.[x] ?? " ";
  }
  find(c) {
    for (let y = 0; y < this.h; y++) {
      const x = this.m.rows[y].indexOf(c);
      if (x >= 0) return [x, y];
    }
    return null;
  }
  born(team) {
    const f = this.find(team === 1 ? "R" : "B") ?? this.find("Y") ?? [2, 2];
    for (let r = 2; r < 9; r++) for (let i = 0; i < 24; i++) {
      const x = Math.round(f[0] + Math.cos(i) * r), y = Math.round(f[1] + Math.sin(i) * r);
      if (".()".includes(this.at(x, y))) return { x: x + 0.5, y: y + 0.5, vx: 0, vy: 0, a: 0, team, flag: false, dead: 0 };
    }
    return { x: f[0] + 1.5, y: f[1] + 0.5, vx: 0, vy: 0, a: 0, team, flag: false, dead: 0 };
  }
  shut(x, y) {
    const s = this.gates.get(key(x, y));
    if (!s) return false;
    return s === "on" || s === "red" && this.ball.team === 2 || s === "blue" && this.ball.team === 1;
  }
  wall(x, y) {
    const c = this.at(x, y);
    return c === "g" ? this.shut(x, y) ? SOLID : "" : POLY[c] ? c : "";
  }
  up(x, y) {
    return (this.used.get(key(x, y)) ?? 0) <= this.t;
  }
  /* left alone, the ball drives itself from flag to flag */
  route() {
    const to = this.goals()[this.goal % this.goals().length], b = this.ball, sx = Math.floor(b.x), sy = Math.floor(b.y), from = /* @__PURE__ */ new Map(), q = [[sx, sy]];
    from.set(key(sx, sy), "");
    const free = (x, y) => {
      const c = this.at(x, y);
      return c !== " " && !POLY[c] && c !== "*" && !(c === "g" && this.shut(x, y)) && c !== "%";
    };
    while (q.length) {
      const [x, y] = q.shift();
      if (x === to[0] && y === to[1]) break;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) {
        const k2 = key(x + dx, y + dy);
        if (from.has(k2) || !free(x + dx, y + dy) || dx && dy && (!free(x + dx, y) || !free(x, y + dy))) continue;
        from.set(k2, key(x, y));
        q.push([x + dx, y + dy]);
      }
    }
    this.path = [];
    let k = key(to[0], to[1]);
    while (from.get(k)) {
      const [x, y] = k.split(",").map(Number);
      this.path.unshift([x + 0.5, y + 0.5]);
      k = from.get(k);
    }
    if (!this.path.length) this.goal++;
  }
  goals() {
    return [this.find("B"), this.find("R"), this.find("Y"), this.find("o"), this.find("p")].filter(Boolean);
  }
  steer() {
    const K = this.keys, b = this.ball;
    let x = +(K.has("ArrowRight") || K.has("KeyD")) - +(K.has("ArrowLeft") || K.has("KeyA")), y = +(K.has("ArrowDown") || K.has("KeyS")) - +(K.has("ArrowUp") || K.has("KeyW"));
    if (this.aim) {
      x = this.aim[0] - b.x;
      y = this.aim[1] - b.y;
      if (Math.hypot(x, y) < 0.6) return [0, 0];
    }
    if (this.self) {
      if (!this.path.length || this.t - this.last > 3) {
        this.last = this.t;
        this.route();
      }
      while (this.path.length && Math.hypot(this.path[0][0] - b.x, this.path[0][1] - b.y) < 0.75) {
        this.path.shift();
        if (!this.path.length) this.goal++;
      }
      const p = this.path[Math.min(1, this.path.length - 1)];
      if (!p) return [0, 0];
      x = p[0] - b.x - b.vx * 0.3;
      y = p[1] - b.y - b.vy * 0.3;
    }
    const l = Math.hypot(x, y);
    return l ? [x / Math.max(1, l), y / Math.max(1, l)].map((v) => this.self || this.aim ? v / Math.max(0.2, Math.min(1, l)) : v) : [0, 0];
  }
  step(dt) {
    this.t += dt;
    const b = this.ball;
    if (b.dead) {
      if (this.t > b.dead) {
        this.ball = this.born(b.team);
        this.path = [];
      }
      return;
    }
    const [ax, ay] = this.steer(), top = 6.25;
    for (const [i, a] of [["vx", ax], ["vy", ay]]) if (a && (Math.sign(a) !== Math.sign(b[i]) || Math.abs(b[i]) < top)) b[i] += a * 3.75 * dt;
    b.vx *= 1 - 0.5 * dt;
    b.vy *= 1 - 0.5 * dt;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.a += b.vx * dt * 1.1;
    for (let n = 0; n < 3; n++) if (!this.push()) break;
    this.touch();
  }
  push() {
    const b = this.ball;
    let best = 0, nx = 0, ny = 0;
    for (let y = Math.floor(b.y - R); y <= Math.floor(b.y + R); y++) for (let x = Math.floor(b.x - R); x <= Math.floor(b.x + R); x++) {
      const c = this.wall(x, y);
      if (!c) continue;
      const p = POLY[c];
      let inside = true, d = 1e9, px = 0, py = 0;
      for (let i = 0; i < p.length; i++) {
        const [a0, a1] = p[i], [b0, b1] = p[(i + 1) % p.length], ex = b0 - a0, ey = b1 - a1, rx = b.x - x - a0, ry = b.y - y - a1;
        if (ex * ry - ey * rx < 0) inside = false;
        const t = Math.max(0, Math.min(1, (rx * ex + ry * ey) / (ex * ex + ey * ey))), qx = rx - ex * t, qy = ry - ey * t, l = Math.hypot(qx, qy);
        if (l < d) {
          d = l;
          px = qx;
          py = qy;
        }
      }
      const deep = inside ? R + d : R - d;
      if (deep <= best || !d) continue;
      best = deep;
      const s = inside ? -1 : 1;
      nx = px / d * s;
      ny = py / d * s;
    }
    if (best <= 1e-6) return false;
    b.x += nx * best;
    b.y += ny * best;
    const v = b.vx * nx + b.vy * ny;
    if (v < 0) {
      b.vx -= 1.2 * v * nx;
      b.vy -= 1.2 * v * ny;
    }
    return true;
  }
  touch() {
    const b = this.ball, X = Math.floor(b.x), Y = Math.floor(b.y);
    let press = null;
    for (let y = Y - 1; y <= Y + 1; y++) for (let x = X - 1; x <= X + 1; x++) {
      const c = this.at(x, y), dx = b.x - x - 0.5, dy = b.y - y - 0.5, d = Math.hypot(dx, dy), k = key(x, y);
      if (c === "*" && d < R + 0.35) {
        this.marks.push({ x: b.x, y: b.y, t: this.t, team: b.team, i: Math.floor(Math.random() * 7) }); /* a pack may have fewer */
        if (this.marks.length > 14) this.marks.shift();
        b.dead = this.t + 1.4;
        b.flag = false;
        return;
      }
      if (d > R + 0.34) continue;
      if ((c === "o" || c === "h" && b.team === 1 || c === "j" && b.team === 2) && this.up(x, y)) {
        const v = Math.hypot(b.vx, b.vy);
        if (v > 0.2) {
          b.vx += b.vx / v * 6.5;
          b.vy += b.vy / v * 6.5;
          this.used.set(k, this.t + 5);
        }
      } else if (c === "%" && this.up(x, y) && d) {
        b.vx = dx / d * 11;
        b.vy = dy / d * 11;
        this.used.set(k, this.t + 6);
      } else if (c === "p" && this.up(x, y)) {
        this.used.set(k, this.t + 7);
        this.pu.set(k, (this.pu.get(k) + 1) % 3);
      } else if (c === "@" && this.up(x, y) && d < 0.5) {
        const to = this.m.portals[k];
        if (to) {
          b.x = to[0] + 0.5;
          b.y = to[1] + 0.5;
          this.used.set(k, this.t + 3);
          this.used.set(key(to[0], to[1]), this.t + 3);
          this.path = [];
          return;
        }
      } else if (c === "b") press = k;
      else if (c === (b.team === 1 ? "B" : "R") || c === "Y") b.flag = true;
      else if (c === (b.team === 1 ? "R" : "B")) b.flag = false;
      if (c === "[" && b.team === 2 || c === "]" && b.team === 1) b.flag = false;
    }
    for (const k of this.gates.keys()) this.gates.set(k, this.m.gates[k] ?? "off");
    if (press) for (const [x, y] of this.m.switches[press] ?? []) {
      const k = key(x, y), was = this.m.gates[k] ?? "off";
      this.gates.set(k, was === "off" ? "on" : was === "on" ? "off" : was === "red" ? "blue" : "red");
    }
  }
  /* outside the map the pack's own wall goes on to every side, and the light falls off softly */
  around(g, W, H, S, cx, cy, back, seenW = W, seenH = H) {
    if (!this.wall_ || this.wall_.of !== this.s.tiles) {
      const c = document.createElement("canvas"); c.width = c.height = 40; const q = c.getContext("2d");
      FULL_QUARTERS.forEach((v, k) => { const [a, b] = quarterAt(v), x = k === 1 || k === 2 ? 20 : 0, y = k > 1 ? 20 : 0; q.drawImage(this.s.tiles, a * 20, b * 20, 20, 20, x, y, 20, 20); });
      this.wall_ = { of: this.s.tiles, c };
    }
    const k = S / 40, ox = Math.round(W / 2 - cx * S), oy = Math.round(H / 2 - cy * S);
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = back; g.fillRect(0, 0, W, H);
    g.setTransform(k, 0, 0, k, ox, oy); g.globalAlpha = 0.62; g.fillStyle = g.createPattern(this.wall_.c, "repeat"); g.fillRect(-ox / k, -oy / k, W / k, H / k); g.globalAlpha = 1;
    /* an oval of light round the map */
    const w = this.w * 20, h = this.h * 20, far = Math.max(1.9, 1.15 * Math.hypot(seenW / k / 2 / w, seenH / k / 2 / h));
    g.setTransform(k * w, 0, 0, k * h, ox + w * k, oy + h * k);
    const l = g.createRadialGradient(0, 0, 0.9, 0, 0, far); l.addColorStop(0, "rgba(8,10,13,0)"); l.addColorStop(1, "rgba(8,10,13,0.86)"); g.fillStyle = l;
    g.fillRect((-ox - w * k) / (k * w), (-oy - h * k) / (k * h), W / (k * w), H / (k * h));
    g.setTransform(1, 0, 0, 1, 0, 0);
  }
  /* ctx in canvas pixels, S of them a tile, the middle of the picture at (cx, cy) tiles */
  paint(g, W, H, S, cx, cy, back = "#0b0d12") {
    const s = this.s, k = S / 40, f = Math.floor(this.t * 6), b = this.ball;
    const ground = (g2, w2, h2, x2, y2) => {
      this.around(g2, w2, h2, S, x2, y2, back, W, H);
      g2.imageSmoothingEnabled = true;
      g2.imageSmoothingQuality = "high";
      g2.setTransform(k, 0, 0, k, Math.round(w2 / 2 - x2 * S), Math.round(h2 / 2 - y2 * S));
      g2.drawImage(this.still, 0, 0);
    };
    /* all that does not move is drawn once and kept: the view while the camera rests, or, when it follows the ball, all it can see (reach: width, height, middle) */
    const [bw, bh, bx, by] = this.reach ?? [W, H, cx, cy], kept = this.kept ??= { c: document.createElement("canvas"), at: "", of: null, drawn: false }, at = [W, H, S, bw, bh, bx, by].join();
    if (kept.at !== at || kept.of !== this.still) {
      kept.at = at; kept.of = this.still; kept.drawn = false; ground(g, W, H, cx, cy);
    } else {
      if (!kept.drawn) { if (kept.c.width !== bw || kept.c.height !== bh) { kept.c.width = bw; kept.c.height = bh; } ground(kept.c.getContext("2d", { alpha: false }), bw, bh, bx, by); kept.drawn = true; }
      g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1;
      g.drawImage(kept.c, Math.round(W / 2 - cx * S) - Math.round(bw / 2 - bx * S), Math.round(H / 2 - cy * S) - Math.round(bh / 2 - by * S));
    }
    g.imageSmoothingEnabled = true;
    g.imageSmoothingQuality = "high";
    g.setTransform(k, 0, 0, k, Math.round(W / 2 - cx * S), Math.round(H / 2 - cy * S));
    for (const q of this.marks) {
      const l = this.t - q.t;
      if (l > 24) continue;
      g.globalAlpha = Math.min(1, (24 - l) / 8);
      g.drawImage(s.splats, (q.i % Math.floor(s.splats.width / 120)) * 120, (q.team - 1) * 120, 120, 120, q.x * 40 - 60, q.y * 40 - 60, 120, 120);
    }
    g.globalAlpha = 1;
    const own = b.team === 1 ? "B" : "R";
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) {
      const c = this.m.rows[y][x];
      if (!"ohjp%b@gRBYw".includes(c)) continue;
      const on = this.up(x, y), strip = (n) => g.drawImage(s[n], (on ? f % (Math.floor(s[n].width / 40) - 1) : Math.floor(s[n].width / 40) - 1) * 40, 0, 40, 40, x * 40, y * 40, 40, 40);
      if (c === "o") strip("speedpad");
      else if (c === "h") strip("speedpadred");
      else if (c === "j") strip("speedpadblue");
      else if (c === "@") strip("portal");
      else if (c === "p") cell(g, s, 12, on ? 4 + this.pu.get(key(x, y)) : 8, x, y);
      else if (c === "%") cell(g, s, 12, on ? 1 : 2, x, y);
      else if (c === "b") cell(g, s, 13, 6, x, y);
      else if (c === "w") g.drawImage(s.gravitywell, x * 40, y * 40);
      else if (c === "g") cell(g, s, { off: 12, on: 13, red: 14, blue: 15 }[this.gates.get(key(x, y))] ?? 12, 3, x, y);
      else cell(g, s, c === "Y" ? 13 : c === "R" ? 14 : 15, b.flag && (c === own || c === "Y") ? 2 : 1, x, y);
    }
    if (!b.dead) this.disc(g, b.x, b.y, b.a, b.team, b.flag ? this.find("Y") ? 0 : b.team === 1 ? 2 : 1 : -1);
  }
  disc(g, x, y, a, team, flag) {
    g.save();
    g.translate(x * 40, y * 40);
    g.rotate(a);
    g.drawImage(this.s.tiles, (13 + team) * 40, 0, 40, 40, -20, -20, 40, 40);
    g.restore();
    if (flag >= 0) g.drawImage(this.s.tiles, (13 + flag) * 40, 40, 40, 40, x * 40 - 7, y * 40 - 52, 40, 40);
  }
};
/* which piece lies at a place, by the names in mix.js. near: a finger is not that exact, so a piece beside the place counts too */
function pieceAt(f, x, y, near = 0) {
  const b = f.ball, SMALL = { o: "pads", h: "pads", j: "pads", "@": "portals", w: "portals", "%": "bomb", "*": "spike", g: "gates", b: "button", p: "power", R: "flags", B: "flags", Y: "flags" };
  if (!b.dead && Math.hypot(b.x - x, b.y - y) < 0.55 + near / 2) return { k: "balls", x: b.x - 0.5, y: b.y - 0.5 };
  const X = Math.floor(x), Y = Math.floor(y);
  if (SMALL[f.at(X, Y)]) return { k: SMALL[f.at(X, Y)], x: X, y: Y };
  if (near) for (let r = Y - 1; r <= Y + 1; r++) for (let c = X - 1; c <= X + 1; c++) if (SMALL[f.at(c, r)] && Math.hypot(c + 0.5 - x, r + 0.5 - y) < 0.5 + near) return { k: SMALL[f.at(c, r)], x: c, y: r };
  const q = f.marks.find((m) => f.t - m.t < 22 && Math.hypot(m.x - x, m.y - y) < 0.8); if (q) return { k: "splats", x: q.x - 0.5, y: q.y - 0.5 };
  const at = f.at(X, Y), u = x - X, v = y - Y, wall = { "#": true, "1": v > u, "7": u + v < 1, "9": u > v, "3": u + v > 1 }[at];
  return { k: at === " " || wall ? "walls" : FLOOR[at] ? "team" : "floor", x: X, y: Y };
}
export {
  pieceAt,
  FILES,
  Field,
  layer
};
