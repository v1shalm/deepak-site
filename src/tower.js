// The career tower for About: a tilted stack of discs on a blue field, after the
// "25 Years of Processing" graphic. Each band repeats one real fact about Deepak;
// the caps carry print patterns. Scroll stacks the discs, then scrubs his roles.
import * as THREE from 'three';

const FONT = '"Instrument Sans", sans-serif';

function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')];
}

function texture(c) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

// A band of repeating type that wraps the disc's side.
function bandTexture(text, style) {
  // The canvas is a whole number of repeats wide, so the band wraps without a seam.
  const font = `${style.italic ? 'italic ' : ''}700 ${style.size || 92}px ${FONT}`;
  const unit = `${text}  ·  `;
  const probe = canvas(8, 8)[1];
  probe.font = font;
  const w = Math.ceil(probe.measureText(unit).width);
  const width = w * Math.max(1, Math.round(2048 / w));
  const [c, ctx] = canvas(width, 150);
  ctx.fillStyle = style.bg;
  ctx.fillRect(0, 0, width, 150);
  ctx.fillStyle = style.fg;
  ctx.font = font;
  ctx.textBaseline = 'middle';
  for (let x = 0; x < width; x += w) ctx.fillText(unit, x, 80);
  if (style.rule) {
    ctx.fillRect(0, 8, width, 4);
    ctx.fillRect(0, 138, width, 4);
  }
  const t = texture(c);
  t.wrapS = THREE.RepeatWrapping;
  return t;
}

// Print patterns for the caps.
function capTexture(kind) {
  const [c, ctx] = canvas(512, 512);
  const cx = 256;
  if (kind === 'stripes') {
    ctx.fillStyle = '#ff7a2f';
    ctx.fillRect(0, 0, 512, 512);
    ctx.strokeStyle = '#6a2bd8';
    ctx.lineWidth = 9;
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * 120, cx + Math.sin(a) * 120);
      ctx.lineTo(cx + Math.cos(a) * 240, cx + Math.sin(a) * 240);
      ctx.stroke();
    }
  } else if (kind === 'hatch') {
    ctx.fillStyle = '#b7e36a';
    ctx.fillRect(0, 0, 512, 512);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    for (let x = -512; x < 1024; x += 12) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 512, 512);
      ctx.stroke();
    }
  } else if (kind === 'grad') {
    const g = ctx.createRadialGradient(200, 180, 20, cx, cx, 300);
    g.addColorStop(0, '#ffd2f4');
    g.addColorStop(0.5, '#b06cff');
    g.addColorStop(1, '#4b2bd0');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 512);
  } else if (kind === 'dots') {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, 512, 512);
    ctx.fillStyle = '#111111';
    for (let y = 8; y < 512; y += 22) for (let x = 8; x < 512; x += 22) {
      ctx.beginPath();
      ctx.arc(x + ((y / 22) % 2) * 11, y, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (kind === 'rings') {
    ctx.fillStyle = '#111111';
    ctx.fillRect(0, 0, 512, 512);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 5;
    for (let r = 20; r < 260; r += 22) {
      ctx.beginPath();
      ctx.arc(cx, cx, r, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else {
    ctx.fillStyle = '#ff4fb0';
    ctx.fillRect(0, 0, 512, 512);
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx, cx);
      ctx.arc(cx, cx, 260, a, a + Math.PI / 24);
      ctx.fill();
    }
  }
  return texture(c);
}

const STYLES = [
  { bg: '#ffffff', fg: '#111111' },
  { bg: '#111111', fg: '#ffffff' },
  { bg: '#ffffff', fg: '#6a2bd8', italic: true },
  { bg: '#ff7a2f', fg: '#111111', rule: true },
  { bg: '#ffffff', fg: '#ff4fb0' },
  { bg: '#b7e36a', fg: '#111111' },
  { bg: '#111111', fg: '#ff7a2f', italic: true },
  { bg: '#ffffff', fg: '#2b3cff', rule: true },
];
const CAPS = ['grad', 'hatch', 'stripes', 'dots', 'rings', 'fan', 'stripes', 'hatch'];

export class Tower {
  // items: [{ text, role }] bottom to top; role marks the discs the slider visits.
  constructor(canvasEl, { items, reduced }) {
    this.canvas = canvasEl;
    this.reduced = reduced;
    this.renderer = new THREE.WebGLRenderer({ canvas: canvasEl, antialias: true, alpha: true });
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
    this.camera.position.set(0, 2.4, 17);
    this.camera.lookAt(0, 0.4, 0);
    // The tilt lives on an outer group; the inner group spins about the tower's own axis.
    this.tilt = new THREE.Group();
    this.tilt.rotation.set(0.42, 0, -0.3);
    this.scene.add(this.tilt);
    this.group = new THREE.Group();
    this.tilt.add(this.group);
    this.assemble = reduced ? 1 : 0;
    this.active = -1;
    this.time = 0;
    this.discs = [];
    this.items = items;
    // Drag to spin: the tower follows the pointer and coasts to a stop.
    this.spin = 0;
    this.spinVel = 0;
    let lastX = null;
    canvasEl.addEventListener('pointerdown', (e) => {
      lastX = e.clientX;
      canvasEl.setPointerCapture(e.pointerId);
    });
    canvasEl.addEventListener('pointermove', (e) => {
      if (lastX === null) return;
      const dx = e.clientX - lastX;
      lastX = e.clientX;
      this.spin += dx * 0.01;
      this.spinVel = dx * 0.6;
    });
    const release = () => (lastX = null);
    canvasEl.addEventListener('pointerup', release);
    canvasEl.addEventListener('pointercancel', release);

    const H = 0.62;
    const gap = 0.16;
    const n = items.length;
    items.forEach((item, i) => {
      const r = 2.2 + Math.sin(i * 1.7) * 0.35 + (i === n - 1 ? 0.3 : 0);
      const disc = new THREE.Group();
      const band = new THREE.Mesh(
        new THREE.CylinderGeometry(r, r, H, 128, 1, true),
        new THREE.MeshBasicMaterial({ map: bandTexture(item.text, STYLES[i % STYLES.length]), side: THREE.DoubleSide }),
      );
      band.material.map.repeat.set(2, 1);
      const cap = new THREE.Mesh(new THREE.CircleGeometry(r * 0.995, 96), new THREE.MeshBasicMaterial({ map: capTexture(CAPS[i % CAPS.length]), side: THREE.DoubleSide }));
      cap.rotation.x = -Math.PI / 2;
      cap.position.y = H / 2;
      disc.add(band, cap);
      const y = (i - (n - 1) / 2) * (H + gap);
      const from = new THREE.Vector3((Math.random() - 0.5) * 16, y + (Math.random() - 0.5) * 12, (Math.random() - 0.5) * 8);
      const fromRot = new THREE.Euler((Math.random() - 0.5) * 3, Math.random() * 6, (Math.random() - 0.5) * 3);
      disc.userData = { y, from, fromRot, spin: (i % 2 ? 1 : -1) * (0.12 + (i % 3) * 0.05), delay: i / n, role: item.role };
      this.group.add(disc);
      this.discs.push(disc);
    });

    // A gradient sphere at the foot of the tower, as in the reference.
    const [sc, sctx] = canvas(256, 256);
    const g = sctx.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, '#ffd2f4');
    g.addColorStop(0.5, '#b06cff');
    g.addColorStop(1, '#3b1fb0');
    sctx.fillStyle = g;
    sctx.fillRect(0, 0, 256, 256);
    this.sphere = new THREE.Mesh(new THREE.SphereGeometry(1.7, 48, 32), new THREE.MeshBasicMaterial({ map: texture(sc) }));
    this.sphere.position.y = this.discs[0].userData.y - 1.3;
    this.group.add(this.sphere);
    this.resize();
  }

  // Redraw the type bands, for when the web font arrives after first paint.
  refreshText() {
    this.discs.forEach((d, i) => {
      const band = d.children[0];
      const old = band.material.map;
      band.material.map = bandTexture(this.items[i].text, STYLES[i % STYLES.length]);
      band.material.map.repeat.set(2, 1);
      band.material.needsUpdate = true;
      old.dispose();
    });
  }

  resize() {
    const w = this.canvas.clientWidth;
    const h = this.canvas.clientHeight;
    if (!w || !h) return;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    // Pull back on narrow canvases so the whole tower stays in frame.
    this.camera.position.z = 17 * Math.max(1, 0.9 / this.camera.aspect);
    this.camera.updateProjectionMatrix();
  }

  tick(dt) {
    if (!this.reduced) this.time += dt;
    const ease = (t) => 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3);
    this.discs.forEach((d, i) => {
      const u = d.userData;
      const p = ease((this.assemble - u.delay * 0.55) / 0.45);
      const on = u.role === this.active;
      u.push = (u.push || 0) + ((on ? 1 : 0) - (u.push || 0)) * (1 - Math.exp(-dt * 8));
      d.position.set(u.from.x * (1 - p) + u.push * 1.4, u.from.y * (1 - p) + u.y * p + u.push * 0.15, u.from.z * (1 - p) + u.push * 0.6);
      d.rotation.set(u.fromRot.x * (1 - p), u.fromRot.y * (1 - p) + this.time * u.spin * (1 + u.push * 2), u.fromRot.z * (1 - p));
      const s = 1 + u.push * 0.12;
      d.scale.set(s, s, s);
    });
    this.sphere.rotation.y = this.time * 0.3;
    const sp = ease((this.assemble - 0.05) / 0.5);
    this.sphere.scale.setScalar(Math.max(0.001, sp));
    if (!this.reduced) {
      this.spin += this.spinVel * dt;
      this.spinVel *= Math.exp(-dt * 2.2);
    }
    this.group.rotation.y = this.spin + Math.sin(this.time * 0.15) * 0.12;
    this.renderer.render(this.scene, this.camera);
  }
}
