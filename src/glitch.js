// Generative collage treatments over Deepak's real screenshots.
// Visual language learned from the reference sheet: white ground, flat primaries,
// evenly spaced round-dot lines, glyphs that cluster along paths, tiles cut at full
// resolution, thermal blobs with ringed contours, smeared strip blocks, hard black shapes.
// Every frame hides a clean screenshot. `mix` runs from 1 (collage) to 0 (clean).

export const INK = {
  red: '#E5262A',
  blue: '#1E63E0',
  sky: '#2FA6E8',
  teal: '#3A9BB0',
  green: '#22A246',
  yellow: '#FFE33D',
  pink: '#FF4FB0',
  purple: '#5B3FC4',
  orange: '#FF8A1E',
  black: '#111111',
  white: '#FFFFFF',
};
const BRIGHTS = [INK.red, INK.blue, INK.sky, INK.green, INK.yellow, INK.pink, INK.purple, INK.orange, INK.black];

const PW = 800;
const PH = 450;

function rng(seed) {
  let s = (seed * 9301 + 49297) % 2147483647 || 1;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
}

function canvas(w = PW, h = PH) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d', { willReadFrequently: true })];
}

const imageCache = new Map();
export function loadImage(url) {
  if (!imageCache.has(url)) {
    imageCache.set(
      url,
      new Promise((resolve, reject) => {
        const img = new Image();
        img.decoding = 'async';
        img.onload = () => resolve(img);
        img.onerror = reject;
        img.src = url;
      }),
    );
  }
  return imageCache.get(url);
}

function cover(img) {
  const [c, ctx] = canvas();
  const k = Math.max(PW / img.width, PH / img.height);
  ctx.drawImage(img, (PW - img.width * k) / 2, (PH - img.height * k) / 2, img.width * k, img.height * k);
  return c;
}

const luma = (d, i) => (0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]) / 255;

/* ---------- Drawing primitives ---------- */

// Round dots at even spacing: a zero-length dash with a round cap.
function dotted(ctx, pts, { color, size = 3, gap = 10, offset = 0 }) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = size;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.setLineDash([0, gap]);
  ctx.lineDashOffset = offset;
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.stroke();
  ctx.restore();
}

// Chunky cross with rounded arms, as in the edge panels.
function blobCross(ctx, x, y, s, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, s * 0.62, 0, Math.PI * 2);
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) ctx.arc(x + dx * s * 0.75, y + dy * s * 0.75, s * 0.48, 0, Math.PI * 2);
  ctx.fill();
}

// Thin cross with tapered arms, as in the thermal and contour panels.
function thinCross(ctx, x, y, s, color) {
  ctx.fillStyle = color;
  const w = Math.max(1.4, s * 0.22);
  ctx.fillRect(x - w / 2, y - s, w, s * 2);
  ctx.fillRect(x - s, y - w / 2, s * 2, w);
}

function star(ctx, x, y, r, rot, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = rot - Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 ? r * 0.42 : r;
    ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  ctx.closePath();
  ctx.fill();
}

// A path for glyphs to follow: a loose curve across the frame.
function trail(rand, n = 5) {
  const pts = [];
  let x = rand() * PW * 0.3;
  let y = PH * (0.3 + rand() * 0.6);
  for (let i = 0; i < n; i++) {
    pts.push([x, y]);
    x += PW / n + (rand() - 0.3) * 120;
    y += (rand() - 0.55) * 200;
    y = Math.min(PH - 20, Math.max(20, y));
  }
  return pts;
}

function along(pts, t) {
  const seg = Math.min(pts.length - 2, Math.floor(t * (pts.length - 1)));
  const u = t * (pts.length - 1) - seg;
  const [a, b] = [pts[seg], pts[seg + 1]];
  return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
}

// Orthogonal and 45° runs, like the teal dot-grid panel.
function gridRun(rand, len = 5) {
  const pts = [[Math.round(rand() * 20) * 40, Math.round(rand() * 11) * 40]];
  const dirs = [[1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [1, -1], [-1, 1]];
  for (let i = 0; i < len; i++) {
    const [dx, dy] = dirs[Math.floor(rand() * dirs.length)];
    const step = (2 + Math.floor(rand() * 6)) * 40;
    const [x, y] = pts.at(-1);
    pts.push([x + dx * step, y + dy * step]);
  }
  return pts;
}

function freeRun(rand, len = 6) {
  const pts = [[rand() * PW, rand() * PH]];
  for (let i = 0; i < len; i++) {
    const [x, y] = pts.at(-1);
    pts.push([x + (rand() - 0.5) * 520, y + (rand() - 0.5) * 320]);
  }
  return pts;
}

/* ---------- Static treatment layers ---------- */

function edges(src) {
  const [c, ctx] = canvas();
  const s = src.getContext('2d').getImageData(0, 0, PW, PH).data;
  const out = ctx.createImageData(PW, PH);
  const o = out.data;
  const L = new Float32Array(PW * PH);
  for (let i = 0; i < PW * PH; i++) L[i] = luma(s, i * 4);
  for (let y = 1; y < PH - 1; y++) {
    for (let x = 1; x < PW - 1; x++) {
      const i = y * PW + x;
      const gx = -L[i - PW - 1] - 2 * L[i - 1] - L[i + PW - 1] + L[i - PW + 1] + 2 * L[i + 1] + L[i + PW + 1];
      const gy = -L[i - PW - 1] - 2 * L[i - PW] - L[i - PW + 1] + L[i + PW - 1] + 2 * L[i + PW] + L[i + PW + 1];
      const on = Math.hypot(gx, gy) > 0.5;
      const v = on ? 17 : 255;
      o[i * 4] = o[i * 4 + 1] = o[i * 4 + 2] = v;
      o[i * 4 + 3] = 255;
    }
  }
  ctx.putImageData(out, 0, 0);
  return c;
}

function thermal(src) {
  const [b, bctx] = canvas();
  bctx.filter = 'blur(6px)';
  bctx.drawImage(src, 0, 0);
  const [c, ctx] = canvas();
  const d = bctx.getImageData(0, 0, PW, PH);
  const p = d.data;
  // Bands, light to dark: white, yellow ring, pink, white gap, cyan core.
  const bands = [
    [0.86, [255, 255, 255]],
    [0.8, [255, 236, 120]],
    [0.62, [255, 120, 220]],
    [0.56, [255, 214, 246]],
    [0.4, [255, 255, 255]],
    [0.34, [255, 160, 230]],
    [0.0, [110, 228, 245]],
  ];
  for (let i = 0; i < p.length; i += 4) {
    const l = luma(p, i);
    let col = bands.at(-1)[1];
    for (const [th, cc] of bands) if (l >= th) { col = cc; break; }
    p[i] = col[0];
    p[i + 1] = col[1];
    p[i + 2] = col[2];
  }
  ctx.putImageData(d, 0, 0);
  ctx.filter = 'blur(1.2px)';
  ctx.drawImage(c, 0, 0);
  return c;
}

// Tiles cut from the image at full resolution, growing from one corner over white.
function collage(src, rand) {
  const [c, ctx] = canvas();
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, PW, PH);
  const T = 56;
  const cols = Math.ceil(PW / T);
  const rows = Math.ceil(PH / T);
  const ox = rand() < 0.5 ? 0 : cols - 1;
  const edge = [];
  for (let r = 0; r < rows; r++) {
    for (let k = 0; k < cols; k++) {
      const d = Math.abs(k - ox) / cols + (r / rows) * (0.4 + rand() * 0.5) + rand() * 0.35;
      if (d < 0.72) {
        const jx = (rand() - 0.5) * 10;
        const jy = (rand() - 0.5) * 10;
        ctx.drawImage(src, k * T, r * T, T, T, k * T + jx, r * T + jy, T, T);
        if (d > 0.56) edge.push([k * T + T / 2, r * T + T / 2]);
      }
    }
  }
  c.edge = edge;
  return c;
}

// Single pixel rows stretched sideways and stacked into a block.
function smear(src, rand) {
  const [c, ctx] = canvas();
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, PW, PH);
  ctx.imageSmoothingEnabled = false;
  const x0 = 20 + rand() * 40;
  const w = PW * (0.82 + rand() * 0.1);
  let y = 30 + rand() * 20;
  const yEnd = PH * (0.55 + rand() * 0.2);
  while (y < yEnd) {
    const h = 6 + Math.floor(rand() * 22);
    const sx = Math.floor(rand() * PW);
    const sy = Math.floor(rand() * PH);
    const segW = w * (0.3 + rand() * 0.5);
    const dx = x0 + rand() * (w - segW);
    if (rand() < 0.55) ctx.drawImage(src, sx, sy, 2, 1, dx, y, segW, h);
    else ctx.drawImage(src, sx, sy, segW * 0.5, h * 0.5, dx, y, segW, h);
    if (rand() < 0.5) ctx.drawImage(src, Math.floor(rand() * PW), sy, 1, 1, x0, y, w * rand() * 0.4, h);
    y += h;
  }
  // Coloured corner triangles.
  for (let i = 0; i < 4; i++) {
    const s = 26 + rand() * 40;
    const x = x0 + rand() * w;
    const ty = 30 + rand() * (yEnd - 30);
    ctx.fillStyle = [INK.red, INK.pink, INK.yellow, INK.white][i];
    ctx.beginPath();
    ctx.moveTo(x, ty);
    ctx.lineTo(x + s, ty);
    ctx.lineTo(x + s, ty + s);
    ctx.closePath();
    ctx.fill();
  }
  return c;
}

function gray(src) {
  const [c, ctx] = canvas();
  ctx.filter = 'grayscale(1) contrast(1.15) brightness(1.05)';
  ctx.drawImage(src, 0, 0);
  return c;
}

function blackShapes(src, rand) {
  const [c, ctx] = canvas();
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, PW, PH);
  ctx.fillStyle = INK.black;
  ctx.fillRect(0, 0, PW * 0.24, PH * 0.5);
  ctx.fillRect(PW * 0.48, 0, PW * 0.22, PH * 0.22);
  ctx.beginPath();
  ctx.ellipse(PW * 0.3, PH * 1.18, PW * 0.62, PH * 0.42, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = INK.purple;
  ctx.fillRect(PW * 0.5, PH * 0.76, PW * 0.17, PH * 0.24);
  ctx.fillStyle = INK.white;
  ctx.beginPath();
  ctx.moveTo(PW * 0.5, PH * 0.76);
  ctx.lineTo(PW * 0.56, PH * 0.76);
  ctx.lineTo(PW * 0.5, PH * 0.86);
  ctx.fill();
  ctx.fillStyle = INK.yellow;
  ctx.beginPath();
  ctx.moveTo(PW * 0.66, 0);
  ctx.lineTo(PW, 0);
  ctx.lineTo(PW, PH * 0.16);
  ctx.fill();
  // A smeared strip block of the real image on the right.
  const block = smear(src, rand);
  ctx.drawImage(block, PW * 0.1, PH * 0.06, PW * 0.6, PH * 0.6, PW * 0.66, PH * 0.12, PW * 0.32, PH * 0.6);
  dotted(ctx, [[PW * 0.36, 0], [PW * 0.36, PH * 0.62], [PW * 0.66, PH * 0.62]], { color: INK.yellow, size: 7, gap: 14 });
  dotted(ctx, [[PW * 0.36, 0], [PW * 0.36, PH * 0.62], [PW * 0.66, PH * 0.62]], { color: '#7a6a00', size: 3, gap: 14 });
  return c;
}

/* ---------- Animated glyph layers ---------- */

function buildLayer(recipe, rand, extra) {
  const L = { glyphs: [], lines: [], rects: [] };
  const pickColor = (arr = BRIGHTS) => arr[Math.floor(rand() * arr.length)];
  const along3 = (path, n, make) => {
    for (let i = 0; i < n; i++) {
      const t = Math.pow(rand(), 0.8);
      const [x, y] = along(path, t);
      const spread = 18 + 50 * Math.pow(rand(), 2);
      L.glyphs.push({ ...make(), x: x + (rand() - 0.5) * spread, y: y + (rand() - 0.5) * spread, th: rand(), ph: rand() * 6.28, dir: [rand() - 0.5, rand() - 0.5] });
    }
  };

  switch (recipe) {
    case 'edges': {
      for (let i = 0; i < 3; i++) {
        const x = rand() * PW * 0.7;
        const y = rand() * PH * 0.6;
        const w = 60 + rand() * 180;
        const h = 50 + rand() * 140;
        L.rects.push({ x, y, w, h, color: i % 2 ? '#E85A6A' : '#F07F9A' });
        const path = [[x, y], [x + w, y], [x + w, y + h], [x, y + h], [x, y]];
        along3(path, 26, () => ({ shape: 'blob', s: 6 + rand() * 4, color: pickColor() }));
      }
      L.lines.push({ pts: [[0, PH * 0.72], [PW, PH * 0.72]], color: '#9a9a9a', size: 2, gap: 6, speed: 0 });
      L.lines.push({ pts: [[0, PH * 0.18], [PW, PH * 0.18]], color: '#b5b5b5', size: 2, gap: 6, speed: 0 });
      break;
    }
    case 'thermal': {
      for (let k = 0; k < 3; k++) along3(trail(rand), 40, () => ({ shape: 'thin', s: 3 + rand() * 5, color: pickColor([INK.black, INK.purple, INK.blue, INK.red, INK.green, INK.pink, INK.sky]) }));
      L.glyphs.push({ shape: 'square', s: 9, x: rand() * PW * 0.3, y: PH * 0.75, color: INK.orange, th: 0.1, ph: 0, dir: [0, 0] });
      break;
    }
    case 'collage': {
      const edge = extra?.edge || [];
      for (let i = 0; i < 70 && edge.length; i++) {
        const [x, y] = edge[Math.floor(rand() * edge.length)];
        L.glyphs.push({ shape: 'star', s: 6 + rand() * 5, x: x + (rand() - 0.5) * 60, y: y + (rand() - 0.5) * 60, color: pickColor([INK.pink, INK.yellow, INK.green, INK.sky, INK.black, INK.white, INK.red]), th: rand(), ph: rand() * 6.28, dir: [rand() - 0.5, rand() - 0.5], rot: rand() * 6 });
      }
      L.lines.push({ pts: [[PW * 0.02, PH * 0.4], [PW * 0.2, 0]], color: '#C2405A', size: 1.5, gap: 0, speed: 0, solid: true });
      break;
    }
    case 'dotgrid': {
      for (let i = 0; i < 4; i++) L.lines.push({ pts: gridRun(rand), color: INK.teal, size: 5, gap: 18, speed: 10 + rand() * 8 });
      for (let i = 0; i < 4; i++) L.lines.push({ pts: gridRun(rand), color: '#F3E58A', size: 3, gap: 9, speed: 0 });
      L.glyphs.push({ shape: 'square', s: 10, x: PW * 0.75, y: PH * 0.48, color: INK.green, th: 0.2, ph: 0, dir: [1, 0] });
      L.glyphs.push({ shape: 'blob', s: 7, x: PW * 0.6, y: PH * 0.86, color: INK.red, th: 0.3, ph: 1, dir: [0, 1] });
      L.glyphs.push({ shape: 'dot', s: 7, x: PW * 0.1, y: PH * 0.8, color: INK.orange, th: 0.4, ph: 2, dir: [-1, 0] });
      L.glyphs.push({ shape: 'blob', s: 14, x: PW * 0.48, y: PH * 0.25, color: INK.yellow, th: 0.1, ph: 3, dir: [0, -1] });
      break;
    }
    case 'field': {
      for (let i = 0; i < 9; i++) L.lines.push({ pts: freeRun(rand), color: i % 3 === 0 ? '#ffd0d6' : '#ffffff', size: 4.5, gap: 13, speed: 6 + rand() * 6 });
      for (let i = 0; i < 4; i++) L.lines.push({ pts: freeRun(rand), color: extra?.dark || '#7a0d10', size: 2.4, gap: 6, speed: 0 });
      for (let i = 0; i < 3; i++) L.lines.push({ pts: freeRun(rand, 3), color: INK.orange, size: 2, gap: 5, speed: 0, dash: [6, 4] });
      L.lines.push({ pts: [[0, PH * 0.1], [PW * 0.55, PH * 0.98]], color: 'rgba(120,120,140,0.55)', size: 7, gap: 0, speed: 0, solid: true });
      break;
    }
    case 'photonet': {
      for (let i = 0; i < 8; i++) L.lines.push({ pts: freeRun(rand), color: '#ffffff', size: 5, gap: 16, speed: 8 });
      for (let i = 0; i < 6; i++) L.lines.push({ pts: freeRun(rand), color: pickColor(['#E8A0A8', '#E8884A', '#D8445A', '#F3E07A']), size: 3, gap: 8, speed: 0 });
      for (let i = 0; i < 3; i++) L.lines.push({ pts: freeRun(rand, 3), color: 'rgba(90,170,220,0.7)', size: 1.6, gap: 0, speed: 0, solid: true });
      break;
    }
    case 'stars': {
      const path = trail(rand, 6);
      along3(path, 120, () => ({ shape: 'star', s: 7 + rand() * 7, color: pickColor(), rot: (rand() - 0.5) * 0.5 }));
      for (let i = 0; i < 4; i++) {
        const [x, y] = along(path, rand());
        L.glyphs.push({ shape: 'star', s: 26 + rand() * 18, x: x + (rand() - 0.5) * 200, y: y + (rand() - 0.5) * 120, color: pickColor([INK.pink, INK.sky, INK.yellow]), th: rand() * 0.5, ph: rand() * 6, dir: [rand() - 0.5, rand() - 0.5], rot: 0 });
      }
      break;
    }
    case 'smear': {
      L.glyphs.push({ shape: 'square', s: 8, x: 40, y: PH * 0.9, color: INK.black, th: 0.2, ph: 0, dir: [-1, 1] });
      L.glyphs.push({ shape: 'square', s: 6, x: PW * 0.62, y: PH * 0.78, color: '#c49a9a', th: 0.4, ph: 0, dir: [1, 1] });
      break;
    }
    case 'composite': {
      L.glyphs.push({ shape: 'square', s: 7, x: PW * 0.53, y: PH * 0.32, color: '#B85A50', th: 0.3, ph: 0, dir: [0, 1] });
      L.glyphs.push({ shape: 'square', s: 7, x: PW * 0.64, y: PH * 0.79, color: '#B85A50', th: 0.5, ph: 1, dir: [1, 0] });
      L.lines.push({ pts: [[0, PH * 0.62], [PW * 0.36, 0]], color: '#bdbdbd', size: 1.4, gap: 0, speed: 0, solid: true });
      break;
    }
    default:
      break;
  }
  return L;
}

/* ---------- Frame ---------- */

const STATIC = { edges, thermal, collage, smear, photonet: gray, composite: blackShapes };

export class Frame {
  // opts: { url, recipe, seed, field }
  constructor(el, opts) {
    this.el = el;
    this.opts = opts;
    this.canvas = document.createElement('canvas');
    this.canvas.setAttribute('aria-hidden', 'true');
    el.prepend(this.canvas);
    this.ctx = this.canvas.getContext('2d');
    this.mix = opts.startMix ?? 1;
    this.target = this.mix;
    this.time = (opts.seed || 1) * 0.7;
    this.rand = rng(opts.seed || 1);
    this.small = document.createElement('canvas');
    this.ready = false;
    this.visible = false;
    this.lens = null;
    this.flash = 0;
    this.prepare();
  }

  async prepare() {
    if (this.opts.url) {
      this.clean = cover(await loadImage(this.opts.url));
    } else {
      // No screenshot exists: the frame resolves to a drawn card instead.
      const [c, ctx] = canvas();
      this.opts.cleanDraw(ctx, PW, PH);
      this.clean = c;
    }
    const fn = STATIC[this.opts.recipe];
    this.art = fn ? fn(this.clean, this.rand) : null;
    this.layer = buildLayer(this.opts.recipe, this.rand, { edge: this.art?.edge, dark: this.opts.dark });
    this.ready = true;
    this.resize();
  }

  // Size from layout, not the transformed box, so a frame zoomed by GSAP keeps its pixels.
  resize() {
    const w = this.el.offsetWidth || this.el.getBoundingClientRect().width;
    const h = this.el.offsetHeight || this.el.getBoundingClientRect().height;
    const dpr = Math.min(window.devicePixelRatio, 2) * (this.opts.res || 1);
    this.canvas.width = Math.max(1, Math.round(w * dpr));
    this.canvas.height = Math.max(1, Math.round(h * dpr));
    this.draw();
  }

  setTarget(m) {
    this.target = Math.min(1, Math.max(0, m));
  }

  setNow(m) {
    this.target = this.mix = Math.min(1, Math.max(0, m));
    if (this.ready) this.draw();
  }

  tick(dt, reduced) {
    if (!this.ready || !this.visible) return;
    // Frames out of focus redraw at a lower rate, so many can share the screen.
    if (this.fps) {
      this.acc = (this.acc || 0) + dt;
      const moving = Math.abs(this.target - this.mix) > 0.002 || this.lens || this.flash > 0;
      if (!moving && this.acc < 1 / this.fps) return;
      dt = Math.max(dt, this.acc);
      this.acc = 0;
    }
    const prev = this.mix;
    this.mix += (this.target - this.mix) * (1 - Math.exp(-dt * (reduced ? 40 : 6.5)));
    if (Math.abs(this.target - this.mix) < 0.002) this.mix = this.target;
    if (reduced) {
      if (prev !== this.mix || this.dirty) this.draw();
      this.dirty = false;
      return;
    }
    this.time += dt;
    if (this.flash > 0) this.flash = Math.max(0, this.flash - dt * 3.2);
    this.draw();
  }

  // Swap to another treatment of the same screenshot.
  reroll(recipe, field) {
    if (!this.ready) return;
    this.opts.recipe = recipe;
    this.opts.field = field;
    const fn = STATIC[recipe];
    this.art = fn ? fn(this.clean, this.rand) : null;
    this.layer = buildLayer(recipe, this.rand, { edge: this.art?.edge, dark: field === INK.red ? '#7a0d10' : '#0d3a1c' });
    this.flash = 1;
  }

  draw() {
    if (!this.ready) return;
    this.drawn = true;
    const { ctx, canvas } = this;
    const W = canvas.width;
    const H = canvas.height;
    const m = this.mix;
    const { recipe, field } = this.opts;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;

    // The clean screenshot, stepped through big pixels while it resolves.
    const block = Math.round(1 + Math.pow(Math.min(1, m * 1.3), 2) * 30);
    if (block <= 1) {
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(this.clean, 0, 0, W, H);
    } else {
      const sw = Math.max(2, Math.ceil(PW / block));
      const sh = Math.max(2, Math.ceil(PH / block));
      if (this.small.width !== sw || this.small.height !== sh) {
        this.small.width = sw;
        this.small.height = sh;
      }
      this.small.getContext('2d').drawImage(this.clean, 0, 0, sw, sh);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(this.small, 0, 0, W, H);
    }

    const artA = Math.min(1, Math.max(0, (m - 0.12) / 0.55));
    if (artA > 0) {
      ctx.globalAlpha = artA;
      if (field) {
        ctx.fillStyle = field;
        ctx.fillRect(0, 0, W, H);
      } else if (this.art) {
        ctx.imageSmoothingEnabled = recipe !== 'collage';
        ctx.drawImage(this.art, 0, 0, W, H);
      } else {
        ctx.fillStyle = '#fff';
        ctx.fillRect(0, 0, W, H);
      }
      ctx.globalAlpha = 1;
    }

    ctx.setTransform(W / PW, 0, 0, H / PH, 0, 0);
    const L = this.layer;

    if (artA > 0) {
      ctx.globalAlpha = artA;
      for (const r of L.rects) {
        ctx.strokeStyle = r.color;
        ctx.lineWidth = 1.6;
        ctx.strokeRect(r.x, r.y, r.w, r.h);
      }
      for (const l of L.lines) {
        if (l.solid) {
          ctx.strokeStyle = l.color;
          ctx.lineWidth = l.size;
          ctx.setLineDash([]);
          ctx.beginPath();
          ctx.moveTo(l.pts[0][0], l.pts[0][1]);
          for (let i = 1; i < l.pts.length; i++) ctx.lineTo(l.pts[i][0], l.pts[i][1]);
          ctx.stroke();
        } else if (l.dash) {
          ctx.save();
          ctx.strokeStyle = l.color;
          ctx.lineWidth = l.size;
          ctx.setLineDash(l.dash);
          ctx.beginPath();
          ctx.moveTo(l.pts[0][0], l.pts[0][1]);
          for (let i = 1; i < l.pts.length; i++) ctx.lineTo(l.pts[i][0], l.pts[i][1]);
          ctx.stroke();
          ctx.restore();
        } else {
          dotted(ctx, l.pts, { color: l.color, size: l.size, gap: l.gap, offset: -this.time * l.speed });
        }
      }
      ctx.globalAlpha = 1;
    }

    // A scramble flash: strips of the clean image jump sideways for a moment.
    if (this.flash > 0) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      const n = Math.ceil(this.flash * 9);
      for (let i = 0; i < n; i++) {
        const h = (4 + Math.random() * 18) * (H / PH);
        const y = Math.random() * (H - h);
        const dx = (Math.random() - 0.5) * W * 0.3 * this.flash;
        ctx.drawImage(this.clean, 0, (y / H) * PH, PW, (h / H) * PH, dx, y, W, h);
      }
      ctx.setTransform(W / PW, 0, 0, H / PH, 0, 0);
    }

    // The lens: under your pointer the collage clears to the clean screenshot,
    // through a circle built from square pixels.
    const lens = this.lens;
    let lx = -1e4;
    let ly = -1e4;
    let lr = 0;
    if (lens && lens.r > 1) {
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      const step = Math.max(6, Math.round(lens.r / 9));
      ctx.beginPath();
      const x0 = Math.floor((lens.x - lens.r) / step) * step;
      const y0 = Math.floor((lens.y - lens.r) / step) * step;
      for (let y = y0; y < lens.y + lens.r; y += step) {
        for (let x = x0; x < lens.x + lens.r; x += step) {
          if (Math.hypot(x + step / 2 - lens.x, y + step / 2 - lens.y) < lens.r) ctx.rect(x, y, step, step);
        }
      }
      ctx.clip();
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(this.clean, 0, 0, W, H);
      ctx.restore();
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.strokeStyle = INK.teal;
      ctx.lineWidth = Math.max(3, lens.r / 34);
      ctx.lineCap = 'round';
      ctx.setLineDash([0, lens.r / 5]);
      ctx.lineDashOffset = -this.time * 30;
      ctx.beginPath();
      ctx.arc(lens.x, lens.y, lens.r + step * 0.6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      ctx.setTransform(W / PW, 0, 0, H / PH, 0, 0);
      lx = (lens.x / W) * PW;
      ly = (lens.y / H) * PH;
      lr = (lens.r / W) * PW;
    }

    // Glyphs scatter out and drop away as the frame resolves, least stubborn first,
    // and move out of the lens's way.
    for (const g of L.glyphs) {
      const on = Math.min(1, Math.max(0, (m - g.th * 0.8) / 0.2));
      if (on <= 0.01) continue;
      const push = (1 - on) * 80;
      const bob = Math.sin(this.time * 1.4 + g.ph) * 1.2;
      let x = g.x + g.dir[0] * push;
      let y = g.y + g.dir[1] * push + bob;
      if (lr > 0) {
        const dx = x - lx;
        const dy = y - ly;
        const d = Math.hypot(dx, dy) || 1;
        const reach = lr * 1.35;
        if (d < reach) {
          const k = Math.pow(1 - d / reach, 1.5) * reach;
          x += (dx / d) * k;
          y += (dy / d) * k;
        }
      }
      ctx.globalAlpha = on;
      if (g.shape === 'blob') blobCross(ctx, x, y, g.s, g.color);
      else if (g.shape === 'thin') thinCross(ctx, x, y, g.s, g.color);
      else if (g.shape === 'star') star(ctx, x, y, g.s, (g.rot || 0) + Math.sin(this.time * 0.6 + g.ph) * 0.12, g.color);
      else if (g.shape === 'dot') {
        ctx.fillStyle = g.color;
        ctx.beginPath();
        ctx.arc(x, y, g.s, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = g.color;
        ctx.fillRect(x - g.s, y - g.s, g.s * 2, g.s * 2);
      }
    }
    ctx.globalAlpha = 1;
  }
}

// Shared glyph drawing for the pointer trail.
export function drawGlyph(ctx, shape, x, y, s, rot, color) {
  if (shape === 'blob') blobCross(ctx, x, y, s, color);
  else if (shape === 'thin') thinCross(ctx, x, y, s, color);
  else star(ctx, x, y, s, rot, color);
}

export { dotted, blobCross, thinCross, star };
