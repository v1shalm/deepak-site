// The hero: one generative collage in the reference's language, no screenshots.
// The canvas splits into panels (dot-net fields, thermal blobs, dot grids, star
// streams, traced rectangles, dither bands, black shapes). Your pointer is a lens
// that clears the chaos to white and reveals the line underneath, paints glyph
// trails, and tears the collage when it moves fast. A click rebuilds everything.
import { INK, dotted, blobCross, thinCross, star } from './glitch.js';

const BRIGHTS = [INK.red, INK.blue, INK.sky, INK.green, INK.yellow, INK.pink, INK.purple, INK.orange, INK.black];

function rng(seed) {
  let s = (seed * 9301 + 49297) % 2147483647 || 1;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
}

function offscreen(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return [c, c.getContext('2d')];
}

/* ---------- Layout: split the canvas into panels ---------- */

function split(rect, rand, depth, out) {
  const [x, y, w, h] = rect;
  const small = w < 260 || h < 170;
  if (depth === 0 || small || (depth < 3 && rand() < 0.18)) {
    out.push(rect);
    return;
  }
  const vertical = w / h > 1.25 ? true : w / h < 0.8 ? false : rand() < 0.5;
  const t = 0.34 + rand() * 0.32;
  if (vertical) {
    split([x, y, w * t, h], rand, depth - 1, out);
    split([x + w * t, y, w * (1 - t), h], rand, depth - 1, out);
  } else {
    split([x, y, w, h * t], rand, depth - 1, out);
    split([x, y + h * t, w, h * (1 - t)], rand, depth - 1, out);
  }
}

/* ---------- Procedural textures ---------- */

function noiseField(w, h, rand, cell = 7) {
  const gw = Math.ceil(w / cell) + 2;
  const gh = Math.ceil(h / cell) + 2;
  const g = new Float32Array(gw * gh).map(() => rand());
  return (x, y) => {
    const fx = x / cell;
    const fy = y / cell;
    const ix = Math.floor(fx);
    const iy = Math.floor(fy);
    const tx = fx - ix;
    const ty = fy - iy;
    const sx = tx * tx * (3 - 2 * tx);
    const sy = ty * ty * (3 - 2 * ty);
    const a = g[iy * gw + ix];
    const b = g[iy * gw + ix + 1];
    const c = g[(iy + 1) * gw + ix];
    const d = g[(iy + 1) * gw + ix + 1];
    return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
  };
}

// Banded blobs: white, yellow ring, pink, pale gap, cyan core, like the thermal panels.
function thermalPanel(w, h, rand) {
  const lw = Math.ceil(w / 4);
  const lh = Math.ceil(h / 4);
  const [c, ctx] = offscreen(lw, lh);
  const n1 = noiseField(lw, lh, rand, 22);
  const n2 = noiseField(lw, lh, rand, 9);
  const img = ctx.createImageData(lw, lh);
  const p = img.data;
  const bands = [
    [0.66, [255, 255, 255]],
    [0.6, [255, 236, 120]],
    [0.47, [255, 120, 220]],
    [0.42, [255, 214, 246]],
    [0.3, [255, 255, 255]],
    [0.25, [255, 160, 230]],
    [0.0, [110, 228, 245]],
  ];
  for (let y = 0; y < lh; y++) {
    for (let x = 0; x < lw; x++) {
      const v = n1(x, y) * 0.78 + n2(x, y) * 0.22;
      let col = bands.at(-1)[1];
      for (const [th, cc] of bands) if (v >= th) { col = cc; break; }
      const i = (y * lw + x) * 4;
      p[i] = col[0];
      p[i + 1] = col[1];
      p[i + 2] = col[2];
      p[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const [o, octx] = offscreen(w, h);
  octx.filter = 'blur(2px)';
  octx.drawImage(c, 0, 0, w, h);
  return o;
}

// An ordered-dither band of blue, like the pixel strip in the reference.
function ditherPanel(w, h, rand) {
  const [c, ctx] = offscreen(w, h);
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, w, h);
  const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const px = 4;
  const bandY = h * (0.08 + rand() * 0.2);
  const bandH = h * (0.35 + rand() * 0.25);
  const n = noiseField(w, h, rand, 60);
  for (let y = bandY; y < bandY + bandH; y += px) {
    for (let x = 0; x < w; x += px) {
      const v = n(x, y) * 0.9 + ((y - bandY) / bandH) * 0.4;
      const t = bayer[((x / px) % 4) + ((y / px) % 4) * 4] / 16;
      ctx.fillStyle = v > t + 0.35 ? '#8fd3f0' : v > t ? '#2f8fd0' : '#ffffff';
      ctx.fillRect(x, y, px, px);
    }
  }
  return c;
}

/* ---------- The hero ---------- */

export class Hero {
  constructor(canvas, { reduced, statement, portal = false }) {
    this.portal = portal;
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.reduced = reduced;
    this.statement = statement;
    this.seed = 1 + Math.floor(Math.random() * 9999);
    this.time = 0;
    this.trail = [];
    this.tiles = [];
    this.path = [];
    this.flash = 0;
    this.tear = 0;
    this.lens = { x: 0, y: 0, r: 0, target: 0 };
    this.resize();
  }

  resize() {
    // Layout size, so a canvas scaled by the scroll dive keeps its true dimensions.
    const r = { width: this.canvas.offsetWidth, height: this.canvas.offsetHeight };
    this.dpr = Math.min(window.devicePixelRatio, 2);
    this.w = r.width;
    this.h = r.height;
    this.canvas.width = Math.max(1, Math.round(r.width * this.dpr));
    this.canvas.height = Math.max(1, Math.round(r.height * this.dpr));
    this.generate();
  }

  generate() {
    const rand = rng(this.seed);
    this.rand = rand;
    const { w, h, dpr } = this;
    const gap = 12;
    const leaves = [];
    split([0, 0, w, h], rand, w < 700 ? 3 : 4, leaves);
    const kinds = this.portal
      ? ['field-red', 'spheres', 'thermal', 'shapes', 'dotgrid', 'stars', 'field-green', 'rects', 'composite', 'dither', 'spheres', 'shapes', 'thermal', 'stars']
      : ['field-red', 'thermal', 'dotgrid', 'stars', 'field-green', 'rects', 'composite', 'dither', 'stars', 'thermal', 'dotgrid', 'rects'];
    // Shuffle so every rebuild lands differently.
    for (let i = kinds.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [kinds[i], kinds[j]] = [kinds[j], kinds[i]];
    }
    this.panels = leaves.map(([x, y, pw, ph], i) => ({
      x: x + gap / 2,
      y: y + gap / 2,
      w: pw - gap,
      h: ph - gap,
      kind: kinds[i % kinds.length],
    }));

    const [base, b] = offscreen(w * dpr, h * dpr);
    b.scale(dpr, dpr);
    b.fillStyle = '#fff';
    b.fillRect(0, 0, w, h);
    this.lines = [];
    this.glyphs = [];
    for (const p of this.panels) this.buildPanel(b, p, rand);

    this.base = base;
    this.oval = null;
    if (!this.portal) return this.finishGenerate(w, h, dpr);
    // The portal: an empty oval in the middle of the collage, like the poster's void.
    this.oval = { cx: w / 2, cy: h * 0.5, rx: Math.min(w * 0.27, h * 0.66), ry: h * 0.41 };
    const o = this.oval;
    const inOval = (x, y, pad = 18) => ((x - o.cx) / (o.rx + pad)) ** 2 + ((y - o.cy) / (o.ry + pad)) ** 2 < 1;
    // Streams of loose letters drift around the void.
    const word = 'deepakmaurya';
    for (let k = 0; k < 4; k++) {
      let x = rand() * w;
      let y = rand() * h;
      for (let i = 0; i < 60; i++) {
        const a = rand() * Math.PI * 2;
        x += 15 + Math.cos(a) * 9;
        y += Math.sin(a) * 16;
        if (x < 0 || x > w || y < 0 || y > h) break;
        this.glyphs.push({ shape: 'char', ch: word[Math.floor(rand() * word.length)], x, y, s: 6 + rand() * 3, color: '#111111', ph: rand() * 6.28, panel: null });
      }
    }
    this.glyphs = this.glyphs.filter((g) => !inOval(g.x, g.y));
    this.finishGenerate(w, h, dpr);
  }

  finishGenerate(w, h, dpr) {

    // The line the lens uncovers.
    const [hid, hctx] = offscreen(w * dpr, h * dpr);
    hctx.scale(dpr, dpr);
    hctx.fillStyle = '#fff';
    hctx.fillRect(0, 0, w, h);
    hctx.fillStyle = '#111';
    const size = Math.min(w * 0.13, h * 0.3);
    hctx.font = `600 ${size}px "Instrument Sans", sans-serif`;
    hctx.textBaseline = 'alphabetic';
    const lines = this.statement;
    const total = lines.length * size * 0.92;
    lines.forEach((l, i) => hctx.fillText(l, w * 0.04, h / 2 - total / 2 + size * 0.82 + i * size * 0.92));
    this.hidden = hid;
  }

  buildPanel(b, p, rand) {
    const { x, y, w, h, kind } = p;
    const pick = (arr = BRIGHTS) => arr[Math.floor(rand() * arr.length)];
    const run = (n, free = true) => {
      const pts = [[x + rand() * w, y + rand() * h]];
      for (let i = 0; i < n; i++) {
        const [px, py] = pts.at(-1);
        if (free) pts.push([px + (rand() - 0.5) * w * 0.9, py + (rand() - 0.5) * h * 0.9]);
        else {
          const dirs = [[1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [1, -1]];
          const [dx, dy] = dirs[Math.floor(rand() * dirs.length)];
          const step = (2 + Math.floor(rand() * 5)) * 28;
          pts.push([px + dx * step, py + dy * step]);
        }
      }
      return pts;
    };
    const along = (pts, t) => {
      const seg = Math.min(pts.length - 2, Math.floor(t * (pts.length - 1)));
      const u = t * (pts.length - 1) - seg;
      return [pts[seg][0] + (pts[seg + 1][0] - pts[seg][0]) * u, pts[seg][1] + (pts[seg + 1][1] - pts[seg][1]) * u];
    };
    const glyph = (g) => this.glyphs.push({ panel: p, ph: rand() * 6.28, ...g });

    switch (kind) {
      case 'field-red':
      case 'field-green': {
        const red = kind === 'field-red';
        b.fillStyle = red ? INK.red : INK.green;
        b.fillRect(x, y, w, h);
        for (let i = 0; i < 8; i++) this.lines.push({ panel: p, pts: run(6), color: i % 3 ? '#ffffff' : red ? '#ffc7cf' : '#d6ffd9', size: 4.5, gap: 13, speed: 6 + rand() * 8 });
        for (let i = 0; i < 4; i++) this.lines.push({ panel: p, pts: run(5), color: red ? '#7a0d10' : '#0b3d18', size: 2.4, gap: 6, speed: 0 });
        b.save();
        b.beginPath();
        b.rect(x, y, w, h);
        b.clip();
        b.strokeStyle = INK.orange;
        b.lineWidth = 2;
        b.setLineDash([6, 4]);
        for (let i = 0; i < 3; i++) {
          const pts = run(3);
          b.beginPath();
          b.moveTo(...pts[0]);
          pts.slice(1).forEach((q) => b.lineTo(...q));
          b.stroke();
        }
        b.setLineDash([]);
        b.strokeStyle = 'rgba(120,120,140,0.5)';
        b.lineWidth = 7;
        b.beginPath();
        b.moveTo(x, y + h * rand());
        b.lineTo(x + w, y + h * rand());
        b.stroke();
        b.restore();
        break;
      }
      case 'thermal': {
        b.drawImage(thermalPanel(w, h, rand), x, y, w, h);
        for (let k = 0; k < 3; k++) {
          const pts = run(4);
          for (let i = 0; i < 34; i++) {
            const [gx, gy] = along(pts, rand());
            glyph({ shape: 'thin', x: gx + (rand() - 0.5) * 50, y: gy + (rand() - 0.5) * 50, s: 3 + rand() * 5, color: pick([INK.black, INK.purple, INK.blue, INK.red, INK.green, INK.pink]) });
          }
        }
        b.fillStyle = INK.orange;
        b.fillRect(x + w * 0.1, y + h * 0.75, 14, 14);
        break;
      }
      case 'dotgrid': {
        for (let i = 0; i < 4; i++) this.lines.push({ panel: p, pts: run(5, false), color: INK.teal, size: 5, gap: 18, speed: 12 + rand() * 10 });
        for (let i = 0; i < 4; i++) this.lines.push({ panel: p, pts: run(5, false), color: '#F1E27E', size: 3, gap: 9, speed: 0 });
        glyph({ shape: 'square', x: x + w * rand(), y: y + h * rand(), s: 9, color: INK.green });
        glyph({ shape: 'blob', x: x + w * rand(), y: y + h * rand(), s: 13, color: INK.yellow });
        glyph({ shape: 'dot', x: x + w * rand(), y: y + h * rand(), s: 6, color: INK.orange });
        glyph({ shape: 'blob', x: x + w * rand(), y: y + h * rand(), s: 7, color: INK.red });
        break;
      }
      case 'stars': {
        const pts = run(5);
        const n = Math.round((w * h) / 2600);
        for (let i = 0; i < n; i++) {
          const [gx, gy] = along(pts, Math.pow(rand(), 0.9));
          const spread = 16 + 70 * Math.pow(rand(), 2);
          glyph({ shape: 'star', x: gx + (rand() - 0.5) * spread, y: gy + (rand() - 0.5) * spread, s: 6 + rand() * 7, color: pick(), rot: (rand() - 0.5) * 0.6 });
        }
        for (let i = 0; i < 3; i++) {
          const [gx, gy] = along(pts, rand());
          glyph({ shape: 'star', x: gx + (rand() - 0.5) * 120, y: gy + (rand() - 0.5) * 80, s: 24 + rand() * 18, color: pick([INK.pink, INK.sky, INK.yellow]), rot: 0 });
        }
        break;
      }
      case 'rects': {
        b.strokeStyle = '#b5b5b5';
        b.lineWidth = 2;
        b.setLineDash([0.1, 6]);
        b.lineCap = 'round';
        for (let i = 0; i < 2; i++) {
          const ly = y + h * (0.2 + i * 0.55);
          b.beginPath();
          b.moveTo(x, ly);
          b.lineTo(x + w, ly);
          b.stroke();
        }
        b.setLineDash([]);
        for (let i = 0; i < 3; i++) {
          const rx = x + rand() * w * 0.6;
          const ry = y + rand() * h * 0.55;
          const rw = Math.min(w * 0.4, 60 + rand() * 160);
          const rh = Math.min(h * 0.4, 50 + rand() * 120);
          b.strokeStyle = i % 2 ? '#E85A6A' : '#F07F9A';
          b.lineWidth = 1.6;
          b.strokeRect(rx, ry, rw, rh);
          const pts = [[rx, ry], [rx + rw, ry], [rx + rw, ry + rh], [rx, ry + rh], [rx, ry]];
          for (let k = 0; k < 24; k++) {
            const [gx, gy] = along(pts, rand());
            glyph({ shape: 'blob', x: gx + (rand() - 0.5) * 22, y: gy + (rand() - 0.5) * 22, s: 5 + rand() * 4, color: pick() });
          }
        }
        break;
      }
      case 'dither': {
        b.drawImage(ditherPanel(w, h, rand), x, y, w, h);
        const pts = run(4);
        for (let i = 0; i < 40; i++) {
          const [gx, gy] = along(pts, rand());
          glyph({ shape: 'thin', x: gx + (rand() - 0.5) * 60, y: gy + (rand() - 0.5) * 60, s: 4 + rand() * 6, color: pick([INK.purple, INK.red, INK.green, INK.black, INK.sky, INK.pink]) });
        }
        // A dotted shape: a four-lobed loop of dots.
        const cx = x + w * (0.2 + rand() * 0.3);
        const cy = y + h * 0.65;
        const R = Math.min(w, h) * 0.18;
        const loop = [];
        for (let a = 0; a <= Math.PI * 2 + 0.01; a += 0.05) {
          const rr = R * (0.55 + 0.45 * Math.abs(Math.cos(2 * a)));
          loop.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]);
        }
        this.lines.push({ panel: p, pts: loop, color: INK.teal, size: 3.5, gap: 11, speed: 8 });
        break;
      }
      case 'spheres': {
        // Gradient bubbles packed in a corner, like the poster's top-left.
        const n = Math.round((w * h) / 5200);
        for (let i = 0; i < n; i++) {
          const r = 8 + Math.pow(rand(), 2) * Math.min(w, h) * 0.16;
          const cx = x + rand() * w;
          const cy = y + rand() * h;
          const g = b.createRadialGradient(cx - r * 0.35, cy - r * 0.35, r * 0.1, cx, cy, r);
          const pink = rand() < 0.18;
          g.addColorStop(0, pink ? '#ffd2ec' : '#c9c7ff');
          g.addColorStop(0.55, pink ? '#ff4fb0' : '#8f8cf5');
          g.addColorStop(1, pink ? '#c2187f' : '#4f49d8');
          b.save();
          b.beginPath();
          b.rect(x, y, w, h);
          b.clip();
          b.fillStyle = g;
          b.beginPath();
          b.arc(cx, cy, r, 0, Math.PI * 2);
          b.fill();
          b.restore();
        }
        break;
      }
      case 'shapes': {
        b.save();
        b.beginPath();
        b.rect(x, y, w, h);
        b.clip();
        // Clusters of triangles, a diamond, outlined ellipses and dots.
        for (let i = 0; i < 9; i++) {
          const s = 12 + rand() * 26;
          const tx = x + rand() * w;
          const ty = y + rand() * h;
          b.fillStyle = i % 3 ? INK.black : INK.red;
          b.beginPath();
          b.moveTo(tx, ty - s);
          b.lineTo(tx + s, ty + s * 0.7);
          b.lineTo(tx - s, ty + s * 0.7);
          b.fill();
        }
        const dx = x + w * (0.2 + rand() * 0.6);
        const dy = y + h * (0.2 + rand() * 0.6);
        const ds = Math.min(w, h) * 0.18;
        b.fillStyle = '#E2C84A';
        b.beginPath();
        b.moveTo(dx, dy - ds);
        b.lineTo(dx + ds, dy);
        b.lineTo(dx, dy + ds);
        b.lineTo(dx - ds, dy);
        b.fill();
        for (let i = 0; i < 5; i++) {
          b.fillStyle = [INK.sky, INK.pink, INK.green, '#ffffff', INK.yellow][i];
          b.strokeStyle = '#1d24a8';
          b.lineWidth = 1.6;
          b.beginPath();
          b.ellipse(x + rand() * w, y + rand() * h, 14 + rand() * 50, 10 + rand() * 30, rand() * 3, 0, Math.PI * 2);
          b.fill();
          b.stroke();
        }
        b.restore();
        for (let i = 0; i < 30; i++) glyph({ shape: 'dot', x: x + rand() * w, y: y + rand() * h, s: 3 + rand() * 4, color: pick([INK.yellow, '#ffffff', INK.red, INK.green]) });
        break;
      }
      case 'composite': {
        b.save();
        b.beginPath();
        b.rect(x, y, w, h);
        b.clip();
        b.fillStyle = INK.black;
        b.fillRect(x, y, w * 0.26, h * 0.5);
        b.fillRect(x + w * 0.5, y, w * 0.2, h * 0.22);
        b.beginPath();
        b.ellipse(x + w * 0.3, y + h * 1.2, w * 0.62, h * 0.42, 0, Math.PI, Math.PI * 2);
        b.fill();
        b.fillStyle = INK.purple;
        b.fillRect(x + w * 0.52, y + h * 0.74, w * 0.17, h * 0.26);
        b.fillStyle = INK.yellow;
        b.beginPath();
        b.moveTo(x + w * 0.7, y);
        b.lineTo(x + w, y);
        b.lineTo(x + w, y + h * 0.18);
        b.fill();
        b.restore();
        const border = [[x + w * 0.36, y], [x + w * 0.36, y + h * 0.62], [x + w * 0.68, y + h * 0.62]];
        this.lines.push({ panel: p, pts: border, color: INK.yellow, size: 8, gap: 15, speed: 10 });
        glyph({ shape: 'square', x: x + w * 0.55, y: y + h * 0.33, s: 7, color: '#B85A50' });
        break;
      }
      default:
        break;
    }
  }

  /* ---------- Input ---------- */

  pointer(x, y, ghost = false) {
    const l = this.lens;
    if (l.px != null && !this.reduced) {
      const dx = x - l.px;
      const dy = y - l.py;
      const dist = Math.hypot(dx, dy);
      const n = Math.min(9, Math.floor(dist / 8));
      for (let i = 0; i < n; i++) {
        const t = i / Math.max(1, n);
        this.spawn(l.px + dx * t, l.py + dy * t, dx * 14, dy * 14, Math.random() < 0.03);
      }
      // Fast moves tear the collage and rip tiles out of it; the idle ghost only paints.
      if (!ghost) {
        this.tear = Math.min(1, this.tear + dist / 260);
        if (dist > 26 && Math.random() < Math.min(0.9, dist / 120)) this.rip(x, y, dx * 10, dy * 10);
      }
      this.path.push({ x, y, t: this.time });
    }
    l.x = l.px = x;
    l.y = l.py = y;
  }

  leave() {
    this.lens.px = this.lens.py = null;
  }

  spawn(x, y, vx, vy, big = false, burst = false) {
    const r = Math.random();
    this.trail.push({
      x,
      y,
      vx: vx * (0.25 + Math.random() * 0.35) + (Math.random() - 0.5) * (burst ? 0 : 40),
      vy: vy * (0.25 + Math.random() * 0.35) + (Math.random() - 0.5) * (burst ? 0 : 40),
      shape: r < 0.6 ? 'star' : r < 0.8 ? 'blob' : r < 0.92 ? 'thin' : 'square',
      s: big ? 16 + Math.random() * 20 : 3.5 + Math.random() * 6,
      color: BRIGHTS[Math.floor(Math.random() * BRIGHTS.length)],
      rot: Math.random() * 6.28,
      spin: (Math.random() - 0.5) * 1.4,
      life: 0,
      max: 2.2 + Math.random() * 2.4,
    });
    if (this.trail.length > 800) this.trail.splice(0, this.trail.length - 800);
  }

  // Cut a square out of the collage under the pointer and send it flying.
  rip(x, y, vx, vy) {
    const s = 26 + Math.random() * 54;
    this.tiles.push({
      src: this.base,
      sx: (x - s / 2) * this.dpr,
      sy: (y - s / 2) * this.dpr,
      s,
      x,
      y,
      vx: vx * (0.3 + Math.random() * 0.4) + (Math.random() - 0.5) * 120,
      vy: vy * (0.3 + Math.random() * 0.4) + (Math.random() - 0.5) * 120,
      rot: 0,
      spin: (Math.random() - 0.5) * 6,
      life: 0,
      max: 1.4 + Math.random() * 1.2,
    });
    if (this.tiles.length > 60) this.tiles.shift();
  }

  scramble(x, y) {
    if (!this.reduced) {
      for (let i = 0; i < 46; i++) {
        const a = Math.random() * Math.PI * 2;
        const v = 300 + Math.random() * 900;
        this.spawn(x, y, Math.cos(a) * v, Math.sin(a) * v, i < 3, true);
      }
      for (let i = 0; i < 14; i++) this.rip(x + (Math.random() - 0.5) * 120, y + (Math.random() - 0.5) * 120, (Math.random() - 0.5) * 1600, (Math.random() - 0.5) * 1600);
    }
    this.seed = 1 + Math.floor(Math.random() * 9999);
    this.oldBase = this.base;
    this.generate();
    this.flash = 1;
  }

  /* ---------- Frame ---------- */

  tick(dt, { inside, down }) {
    if (!this.reduced) this.time += dt;
    const l = this.lens;
    const base = Math.min(180, Math.max(84, this.w * 0.085));
    l.target = inside ? (down ? base * 2.6 : base) : 0;
    l.r += (l.target - l.r) * (1 - Math.exp(-dt * (down ? 7 : 11)));
    if (l.r < 0.5) l.r = 0;
    this.tear *= Math.exp(-dt * 3.5);
    this.flash = Math.max(0, this.flash - dt * 2.4);
    this.path = this.path.filter((p) => this.time - p.t < 1.1);
    this.draw(dt);
  }

  draw(dt) {
    const { ctx, w, h, dpr } = this;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(this.base, 0, 0);

    // A rebuild flashes the old collage through in strips.
    if (this.flash > 0 && this.oldBase) {
      const n = Math.ceil(this.flash * 14);
      for (let i = 0; i < n; i++) {
        const sh = (6 + Math.random() * 40) * dpr;
        const sy = Math.random() * (this.canvas.height - sh);
        ctx.drawImage(this.oldBase, 0, sy, this.canvas.width, sh, (Math.random() - 0.5) * 260 * dpr * this.flash, sy, this.canvas.width, sh);
      }
    }

    // Fast pointer moves tear bands of the collage sideways around the pointer.
    if (this.tear > 0.04 && this.lens.px != null) {
      const n = Math.ceil(this.tear * 10);
      for (let i = 0; i < n; i++) {
        const sh = (4 + Math.random() * 26) * dpr;
        const sy = (this.lens.y + (Math.random() - 0.5) * 320) * dpr;
        const dx = (Math.random() - 0.5) * 180 * dpr * this.tear;
        ctx.drawImage(this.base, 0, sy, this.canvas.width, sh, dx, sy, this.canvas.width, sh);
      }
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Dotted lines march, clipped to their panels.
    for (const ln of this.lines) {
      const p = ln.panel;
      ctx.save();
      ctx.beginPath();
      ctx.rect(p.x, p.y, p.w, p.h);
      ctx.clip();
      dotted(ctx, ln.pts, { color: ln.color, size: ln.size, gap: ln.gap, offset: -this.time * ln.speed });
      ctx.restore();
    }

    // The lens clears the collage to white and uncovers the line underneath.
    const l = this.lens;
    if (l.r > 1) {
      const step = Math.max(6, Math.round(l.r / 9));
      ctx.save();
      ctx.beginPath();
      const x0 = Math.floor((l.x - l.r) / step) * step;
      const y0 = Math.floor((l.y - l.r) / step) * step;
      for (let y = y0; y < l.y + l.r; y += step) {
        for (let x = x0; x < l.x + l.r; x += step) {
          if (Math.hypot(x + step / 2 - l.x, y + step / 2 - l.y) < l.r) ctx.rect(x, y, step, step);
        }
      }
      ctx.clip();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(this.hidden, 0, 0);
      ctx.restore();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.strokeStyle = INK.teal;
      ctx.lineWidth = Math.max(3, l.r / 32);
      ctx.lineCap = 'round';
      ctx.setLineDash([0, Math.max(9, l.r / 6)]);
      ctx.lineDashOffset = -this.time * 34;
      ctx.beginPath();
      ctx.arc(l.x, l.y, l.r + step * 0.7, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Panel glyphs bob, and get out of the lens's way.
    for (const g of this.glyphs) {
      let x = g.x;
      let y = g.y + Math.sin(this.time * 1.4 + g.ph) * 1.4;
      if (l.r > 1) {
        const dx = x - l.x;
        const dy = y - l.y;
        const d = Math.hypot(dx, dy) || 1;
        const reach = l.r * 1.35;
        if (d < reach) {
          const k = Math.pow(1 - d / reach, 1.4) * reach;
          x += (dx / d) * k;
          y += (dy / d) * k;
        }
      }
      paintGlyph(ctx, g.shape, x, y, g.s, g.shape === 'char' ? g.ch : (g.rot || 0) + Math.sin(this.time * 0.6 + g.ph) * 0.12, g.color);
    }

    // The portal void and its thin navy rim, with two small circles riding it.
    if (this.oval) {
      const o = this.oval;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(o.cx, o.cy, o.rx, o.ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#1d24a8';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(o.cx, o.cy, o.rx + 10, o.ry + 10, 0, 0, Math.PI * 2);
      ctx.stroke();
      for (const a of [-2.1 + this.time * 0.05, 1.2 + this.time * 0.05]) {
        ctx.beginPath();
        ctx.arc(o.cx + Math.cos(a) * (o.rx + 10), o.cy + Math.sin(a) * (o.ry + 10), 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }

    // The pointer's path: one continuous line of round dots, fading at the tail.
    if (this.path.length > 1) {
      const pts = this.path.map((p) => [p.x, p.y]);
      const age = (this.time - this.path[0].t) / 1.1;
      ctx.globalAlpha = Math.max(0.15, 1 - age * 0.6);
      dotted(ctx, pts, { color: INK.teal, size: 4.5, gap: 13 });
      ctx.globalAlpha = 1;
    }

    // Torn tiles tumble away.
    for (let i = this.tiles.length - 1; i >= 0; i--) {
      const t = this.tiles[i];
      t.life += dt;
      if (t.life > t.max) {
        this.tiles.splice(i, 1);
        continue;
      }
      const damp = Math.exp(-dt * 1.8);
      t.vx *= damp;
      t.vy = t.vy * damp + 320 * dt;
      t.x += t.vx * dt;
      t.y += t.vy * dt;
      t.rot += t.spin * dt;
      const k = t.life / t.max;
      ctx.save();
      ctx.globalAlpha = k > 0.7 ? 1 - (k - 0.7) / 0.3 : 1;
      ctx.translate(t.x, t.y);
      ctx.rotate(t.rot);
      ctx.drawImage(t.src, t.sx, t.sy, t.s * dpr, t.s * dpr, -t.s / 2, -t.s / 2, t.s, t.s);
      ctx.restore();
    }

    // The painted trail drifts, slows and shrinks away.
    for (let i = this.trail.length - 1; i >= 0; i--) {
      const g = this.trail[i];
      g.life += dt;
      if (g.life > g.max) {
        this.trail.splice(i, 1);
        continue;
      }
      const damp = Math.exp(-dt * 2.6);
      g.vx *= damp;
      g.vy *= damp;
      g.x += g.vx * dt;
      g.y += g.vy * dt;
      g.rot += g.spin * dt;
      const k = g.life / g.max;
      const s = g.s * (k < 0.08 ? k / 0.08 : k > 0.7 ? 1 - (k - 0.7) / 0.3 : 1);
      if (s > 0.2) paintGlyph(ctx, g.shape, g.x, g.y, s, g.rot, g.color);
    }
  }
}

function paintGlyph(ctx, shape, x, y, s, rot, color) {
  if (shape === 'blob') blobCross(ctx, x, y, s, color);
  else if (shape === 'thin') thinCross(ctx, x, y, s, color);
  else if (shape === 'star') star(ctx, x, y, s, rot, color);
  else if (shape === 'char') {
    ctx.fillStyle = color;
    ctx.font = `500 ${s * 2}px "Instrument Sans", sans-serif`;
    ctx.fillText(rot, x, y);
  }
  else if (shape === 'dot') {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, s, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = color;
    ctx.fillRect(x - s, y - s, s * 2, s * 2);
  }
}
