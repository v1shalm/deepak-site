// v2: one long scroll in the manner of a studio reel. The name splits around a row
// of project tiles, the tiles orbit, fly past the camera and settle into a small
// cluster; then work, two orange-rimmed arches, crafts, outcomes and contact.
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { cases, roles, person } from './content.js';

gsap.registerPlugin(ScrollTrigger, SplitText);

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => 1 - Math.pow(1 - clamp(t), 3);
const easeIO = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const thumb = (i) => `/v2/t/${String(i % 27).padStart(2, '0')}.jpg`;
// Each tile is one detail cropped from his work, full bleed.
const tileBg = (i) => `#e6e6e3 url(${thumb(i)}) center / cover no-repeat`;

if (reduced) document.documentElement.classList.add('rm');

/* ---------- Smooth scroll ---------- */

let lenis = null;
if (!reduced) {
  lenis = new Lenis({ autoRaf: false, lerp: 0.1 });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="#"]');
  if (!a || a.getAttribute('href').length < 2) return;
  const target = $(a.getAttribute('href'));
  if (!target) return;
  e.preventDefault();
  closeMenu();
  if (lenis) lenis.scrollTo(target, { duration: 1.4 });
  else target.scrollIntoView();
});

/* ---------- Content ---------- */

const ORDER = ['magnifi', 'jove', 'roofdrp', 'biowaste', 'hodge'];

$('.role-strip').innerHTML = roles
  .map(([co, role, dates]) => `<li><strong>${co}</strong><span>${role}</span><span>${dates}</span></li>`)
  .join('');

$('.work-grid').innerHTML = ORDER.map((id) => {
  const c = cases[id];
  const tags = c.kind.split(' · ').map((t) => `<span>↳ ${t}</span>`).join('');
  const media = c.cover
    ? `<img src="${c.cover}" alt="${c.name}: ${c.title}" loading="lazy" />`
    : `<strong>${c.name}</strong><small>Sportz Interactive</small>`;
  return `<a class="case" href="/#/work/${id}" aria-label="Read the ${c.name} case: ${c.title}">
    <div class="case-media${c.cover ? '' : ' type'}"><div class="tags">${tags}</div>${media}</div>
    <div class="case-meta"><div><h3>${c.name}</h3><p>${c.title}</p></div><span class="yr">${c.meta[0][1].replace(/ for .*/, '')}</span></div>
  </a>`;
}).join('');

const CRAFTS = [
  ['Product thinking', 'Discovery, strategy, complex workflows, rapid 0-to-1 delivery and cross-functional alignment.', ['Discovery', 'Strategy', 'Complex workflows', '0-to-1 delivery', 'Alignment'], [10, 21]],
  ['Design craft', 'Interaction design, visual systems, scalable components, prototyping and motion.', ['Interaction design', 'Visual systems', 'Components', 'Prototyping', 'Motion'], [18, 1]],
  ['Building with AI', 'AI-native product design, working prototypes and implementation with code and AI-assisted tools.', ['AI-native design', 'Working prototypes', 'Code', 'AI-assisted tools'], [16, 22]],
];
$('.cards').innerHTML = CRAFTS.map(
  ([title, body, chips, icons]) => `<article class="card">
    <div class="card-icons" aria-hidden="true">${icons.map((i) => `<span style="background-image:url(${thumb(i)})"></span>`).join('')}</div>
    <h3>${title}</h3><p>${body}</p><ul>${chips.map((c) => `<li>${c}</li>`).join('')}</ul>
  </article>`,
).join('');

const OUTCOMES = [
  ['+27%', 'course completions'],
  ['3×', 'certificates earned'],
  ['+35%', 'session time'],
  ['~25–30%', 'more jobs created'],
  ['~20%', 'faster contractor turnaround'],
  ['6', 'steps from pickup to payment'],
];
$('.out-list').innerHTML = OUTCOMES.map(([v, l]) => `<li>${v}<small>${l}</small></li>`).join('');

// Live time in Mumbai.
const clockFmt = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: person.timeZone });
const tickClock = () => ($('#clock').textContent = clockFmt.format(new Date()));
tickClock();
setInterval(tickClock, 15000);

/* ---------- Menu ---------- */

const menuBtn = $('.menu-pill');
const menu = $('#menu');
function closeMenu() {
  if (menu.hidden) return;
  menu.hidden = true;
  menuBtn.setAttribute('aria-expanded', 'false');
}
menuBtn.addEventListener('click', () => {
  const open = menu.hidden;
  menu.hidden = !open;
  menuBtn.setAttribute('aria-expanded', String(open));
  if (open) menu.querySelector('a').focus();
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !menu.hidden) {
    closeMenu();
    menuBtn.focus();
  }
});
document.addEventListener('pointerdown', (e) => {
  if (!menu.hidden && !menu.contains(e.target) && !menuBtn.contains(e.target)) closeMenu();
});

/* ---------- Contact form: compose an email ---------- */

$('#madlib').addEventListener('submit', (e) => {
  e.preventDefault();
  const f = e.currentTarget;
  const err = $('#ml-error');
  const name = f.name.value.trim();
  const email = f.email.value.trim();
  f.name.removeAttribute('aria-invalid');
  f.email.removeAttribute('aria-invalid');
  if (!name) {
    err.textContent = 'Add your name so I know who’s writing.';
    f.name.setAttribute('aria-invalid', 'true');
    f.name.focus();
    return;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    err.textContent = 'Add an email address I can reply to, like name@company.com.';
    f.email.setAttribute('aria-invalid', 'true');
    f.email.focus();
    return;
  }
  err.textContent = '';
  const help = $$('input[name="help"]:checked', f).map((i) => i.value);
  const body = [
    `Hi Deepak, I’m ${name}${f.company.value.trim() ? ` and I work at ${f.company.value.trim()}` : ''}.`,
    help.length ? `I’m looking for help with: ${help.join(', ')}.` : '',
    f.about.value.trim(),
    `You can reach me at ${email}.`,
  ]
    .filter(Boolean)
    .join('\n\n');
  location.href = `mailto:${person.email}?subject=${encodeURIComponent(`Hello from ${name}`)}&body=${encodeURIComponent(body)}`;
});

/* ---------- Cursor: a trail of coloured squares, and a label over work ---------- */

if (fine && !reduced) {
  const cv = $('.trail');
  const ctx = cv.getContext('2d');
  const COLORS = ['#ff5d1a', '#ffd440', '#ff8fc8', '#b48cff', '#6fa8ff', '#9be27a'];
  const bits = [];
  let lx = null;
  let ly = null;
  const size = () => {
    cv.width = innerWidth * devicePixelRatio;
    cv.height = innerHeight * devicePixelRatio;
  };
  size();
  addEventListener('resize', size);
  addEventListener('pointermove', (e) => {
    if (lx !== null) {
      const d = Math.hypot(e.clientX - lx, e.clientY - ly);
      const n = Math.min(4, Math.floor(d / 14));
      for (let i = 0; i < n; i++) {
        const t = i / Math.max(1, n);
        bits.push({
          x: lerp(lx, e.clientX, t) + (Math.random() - 0.5) * 14,
          y: lerp(ly, e.clientY, t) + 10 + (Math.random() - 0.5) * 14,
          s: 3 + Math.random() * 4,
          c: COLORS[(Math.random() * COLORS.length) | 0],
          life: 1,
        });
      }
    }
    lx = e.clientX;
    ly = e.clientY;
  });
  gsap.ticker.add((_, dtMs) => {
    const dt = dtMs / 1000;
    ctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    for (let i = bits.length - 1; i >= 0; i--) {
      const b = bits[i];
      b.life -= dt * 2.2;
      b.y += dt * 18;
      if (b.life <= 0) {
        bits.splice(i, 1);
        continue;
      }
      ctx.globalAlpha = b.life;
      ctx.fillStyle = b.c;
      ctx.fillRect(b.x, b.y, b.s, b.s);
    }
    if (bits.length > 160) bits.splice(0, bits.length - 160);
  });

  const pill = $('.view-pill');
  const px = gsap.quickTo(pill, 'x', { duration: 0.35, ease: 'power3' });
  const py = gsap.quickTo(pill, 'y', { duration: 0.35, ease: 'power3' });
  addEventListener('pointermove', (e) => {
    px(e.clientX - 20);
    py(e.clientY - 40);
    pill.classList.toggle('on', !!e.target.closest('.case'));
  });
}

/* ---------- The stage: name, tiles, ring, fly-through, cluster ---------- */

const stage = $('.stage');
const word = $('.word');
const gL = $('.wg.l');
const gD = $('.wg.drop');
const gR = $('.wg.r');
const tilesEl = $('.tiles');
const ghostEl = $('.ghost-grid');
const ringText = $('.ring-text');
const who = $('.who');
const heroFoot = $('.hero-foot');

const N = 22;
const RING = 8;
const ROW = 6;
const tiles = Array.from({ length: N }, (_, i) => {
  const el = document.createElement('div');
  el.className = 'tile';
  el.style.background = tileBg(i);
  tilesEl.appendChild(el);
  // Fixed random seeds per tile for the fly-through and the cluster.
  const r1 = Math.sin(i * 12.9898) * 43758.5453;
  const r2 = Math.sin(i * 78.233) * 12345.6789;
  const r3 = Math.sin(i * 39.425) * 24634.6345;
  const fr = (v) => v - Math.floor(v);
  return {
    el,
    fx: (fr(r1) - 0.5) * 2,
    fy: (fr(r2) - 0.5) * 2,
    z0: 2.4 + fr(r3) * 2.2,
    z1: 0.18 + fr(r1 * 1.7) * 0.55,
    ct: i / (N - 1),
    cj: (fr(r2 * 1.3) - 0.5) * 2,
  };
});
const ghosts = Array.from({ length: 0 }, (_, i) => {
  const el = document.createElement('div');
  el.className = 'tile';
  el.style.background = tileBg(i + 9);
  ghostEl.appendChild(el);
  return el;
});

// Who-text words light up as you scroll.
const whoText = $('.who-text');
whoText.innerHTML = whoText.textContent
  .split(' ')
  .map((w) => `<span class="w">${w}</span>`)
  .join(' ');
const whoWords = $$('.w', whoText);

let L = {};
function layout() {
  const W = stage.clientWidth;
  const H = stage.clientHeight;
  // Measure the letter groups at 100px, then size the row to fit the width.
  word.style.fontSize = '100px';
  const wl = gL.offsetWidth / 100;
  const wd = gD.offsetWidth / 100;
  const wr = gR.offsetWidth / 100;
  const k = { tile: 0.82, gap: 0.1, side: 0.13 };
  // Narrow screens carry four tiles so the name stays large.
  const rowN = W < 600 ? 3 : ROW;
  const units = wl + wr + rowN * k.tile + (rowN - 1) * k.gap + 2 * k.side;
  const F = Math.min((W * 0.94) / units, H * 0.3);
  word.style.fontSize = `${F}px`;
  const T = F * k.tile;
  const rowW = units * F;
  const x0 = (W - rowW) / 2;
  const cy = H * (W < 820 ? 0.4 : 0.44);
  const tileX = (i) => x0 + wl * F + k.side * F + i * (T + k.gap * F);
  // The whole word before the split, centred.
  const fullW = (wl + wd + wr) * F;
  const fx = (W - fullW) / 2;
  L = {
    W, H, F, T, cy, rowN,
    lStart: fx, dStart: fx + wl * F, rStart: fx + (wl + wd) * F,
    lEnd: x0, rEnd: x0 + rowW - wr * F,
    tileX,
    ringR: Math.min(W * 0.33, H * 0.36),
    ringT: Math.max(48, Math.min(92, W * 0.062)),
    flyT: Math.max(44, Math.min(80, W * 0.05)),
  };
  ghosts.forEach((g, i) => {
    g.style.display = i < rowN * 2 ? '' : 'none';
    const row = Math.floor(i / rowN);
    const col = i % rowN;
    const s = T * (row ? 0.9 : 1);
    g.style.width = g.style.height = `${s}px`;
    g.style.transform = `translate3d(${tileX(col) + (T - s) / 2}px, ${cy + T * 0.72 + row * T * 1.12}px, 0)`;
  });
  tiles.forEach((t) => (t.el.style.width = t.el.style.height = '100px'));
}

const state = { intro: reduced ? 1 : 0, p: 0 };

function setTile(t, x, y, size, o, rot = 0) {
  const s = size / 100;
  t.el.style.transform = `translate3d(${x - 50}px, ${y - 50}px, 0) rotate(${rot}deg) scale(${s})`;
  t.el.style.opacity = o;
}

function render() {
  const { W, H, F, T, cy, ringR, ringT, flyT } = L;
  const P = state.p;
  const I = state.intro;

  // Phases of the pinned scroll.
  const a = ease((P - 0.03) / 0.17); // row to ring
  const spin = P * 5.2;
  const b = clamp((P - 0.34) / 0.24); // ring to fly-through
  const c = easeIO(clamp((P - 0.56) / 0.18)); // fly-through to cluster
  const d = clamp((P - 0.74) / 0.22); // about text

  // The word: blur in, split around the tiles, then drift apart and fade.
  const split = ease((I - 0.35) / 0.55);
  const yWord = cy - F * 0.52;
  const drift = a * W * 0.12;
  gL.style.transform = `translate3d(${lerp(L.lStart, L.lEnd, split) - drift}px, ${yWord}px, 0)`;
  gR.style.transform = `translate3d(${lerp(L.rStart, L.rEnd, split) + drift}px, ${yWord}px, 0)`;
  gD.style.transform = `translate3d(${L.dStart}px, ${yWord - split * F * 0.2}px, 0) scale(${1 - split * 0.4})`;
  gD.style.opacity = 1 - split;
  const wordO = (1 - a) * clamp(I / 0.3);
  gL.style.opacity = gR.style.opacity = wordO;
  word.style.filter = I < 0.35 ? `blur(${(1 - I / 0.35) * 14}px)` : 'none';
  ghostEl.style.opacity = 0.35 * ease((I - 0.6) / 0.4) * (1 - a * 1.6);

  heroFoot.style.opacity = clamp(I * 2 - 1) * (1 - clamp(a * 2));
  heroFoot.style.transform = `translate3d(0, ${a * -30}px, 0)`;
  ringText.style.opacity = clamp((a - 0.6) / 0.3) * (1 - clamp(b * 2.5));
  who.style.opacity = clamp((P - 0.72) / 0.06);
  whoWords.forEach((w, i) => w.classList.toggle('on', i / whoWords.length < d * 1.05));

  // Cluster geometry: a short diagonal stream above the about text.
  const cx0 = W / 2;
  const clusterTop = H * (0.3 - d * 0.14);
  const clusterLen = Math.min(H * 0.32, 260);

  tiles.forEach((t, i) => {
    // Row and ring positions (only the first tiles belong to them).
    let x;
    let y;
    let s;
    let o;
    const ang = (i / RING) * Math.PI * 2 + spin - Math.PI / 2;
    const ringX = W / 2 + Math.cos(ang) * ringR * 1.25;
    const ringY = H / 2 + Math.sin(ang) * ringR;
    if (i < L.rowN) {
      const pop = ease((I - 0.45 - i * 0.05) / 0.3);
      const ai = ease(a * 1.5 - i * 0.07);
      x = lerp(L.tileX(i) + T / 2, ringX, ai);
      y = lerp(cy, ringY, ai) - Math.sin(ai * Math.PI) * H * 0.08;
      s = lerp(T * (0.6 + 0.4 * pop), ringT, ai);
      o = pop;
    } else if (i < RING) {
      x = ringX;
      y = ringY;
      s = ringT;
      o = clamp((a - 0.5) / 0.4);
    } else {
      x = W / 2;
      y = H / 2;
      s = 0;
      o = 0;
    }
    // Fly-through: every tile rushes past the camera.
    const z = lerp(t.z0, t.z1, b);
    const fx = W / 2 + (t.fx * W * 0.55) / z;
    const fy = H / 2 + (t.fy * H * 0.55) / z;
    const fs = (flyT * 1.6) / z;
    const bIn = ease(b / 0.3);
    if (b > 0) {
      x = lerp(x, fx, bIn);
      y = lerp(y, fy, bIn);
      s = lerp(s, fs, bIn);
      o = i < RING ? o : clamp(b / 0.15);
      if (z < 0.45) o *= clamp((z - 0.18) / 0.27);
    }
    // Cluster: everything collapses into a tiny stream.
    if (c > 0) {
      const along = t.ct;
      const kx = cx0 + lerp(-0.5, 0.5, along) * clusterLen * 0.55 + t.cj * 26;
      const ky = clusterTop + (1 - along) * clusterLen + t.cj * 10;
      const ci = ease(c * 1.3 - along * 0.3);
      x = lerp(x, kx, ci);
      y = lerp(y, ky, ci);
      s = lerp(s, 16 + (i % 3) * 3, ci);
      o = lerp(o, 1, ci);
    }
    setTile(t, x, y, s, o, (1 - c) * b * t.fx * 12);
  });
}

layout();
render();

if (!reduced) {
  gsap.to(state, { intro: 1, duration: 2.4, ease: 'power2.out', delay: 0.15, onUpdate: render });
  ScrollTrigger.create({
    trigger: stage,
    start: 'top top',
    end: '+=520%',
    pin: true,
    scrub: true,
    onUpdate: (st) => {
      state.p = st.progress;
      render();
    },
  });
}

/* ---------- Roles: cells rise in ---------- */

if (!reduced) {
  gsap.from('.role-strip li', {
    y: 40,
    opacity: 0,
    stagger: 0.08,
    duration: 0.9,
    ease: 'expo.out',
    scrollTrigger: { trigger: '.role-strip', start: 'top 85%' },
  });
  gsap.from('.case', {
    y: 80,
    opacity: 0,
    duration: 1.1,
    ease: 'expo.out',
    stagger: 0.1,
    scrollTrigger: { trigger: '.work-grid', start: 'top 85%' },
  });
}

/* ---------- Arches ---------- */

function arch(sel) {
  const el = $(sel);
  const shape = $('.arch-shape', el);
  gsap.fromTo(
    shape,
    { y: 0 },
    {
      y: () => -(el.offsetHeight + shape.offsetWidth * 0.52),
      ease: 'none',
      scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true, invalidateOnRefresh: true },
    },
  );
}
if (!reduced) arch('.arch-up');

/* ---------- Statement: I make [thing] feel effortless ---------- */

const MAKES = [
  ['live video', null, '#ff5d1a'],
  ['learning', 11, '#ffd440'],
  ['roof repairs', 12, '#b48cff'],
  ['waste pickups', 0, '#6fa8ff'],
  ['engineering', 2, '#9be27a'],
];
const chip = $('.chip');
const chipWord = $('.chip-word');
const chipIcon = $('.chip-icon');
let shown = -1;
function showMake(i) {
  if (i === shown) return;
  shown = i;
  const [w, img, col] = MAKES[i];
  chipWord.textContent = w;
  chipIcon.style.backgroundImage = img === null ? 'none' : `url(${thumb(img)})`;
  chipIcon.style.background = img === null ? '#111 url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 20 20%27%3E%3Cpath d=%27M7 5v10l8-5z%27 fill=%27%23fff%27/%3E%3C/svg%3E") center / 70% no-repeat' : '';
  if (img !== null) chipIcon.style.backgroundImage = `url(${thumb(img)})`;
  chip.style.backgroundColor = col;
  if (!reduced) gsap.fromTo(chip, { yPercent: 40, rotate: -6, scale: 0.9 }, { yPercent: 0, rotate: 0, scale: 1, duration: 0.5, ease: 'back.out(2)' });
}
showMake(0);

if (!reduced) {
  const split = SplitText.create($$('.make .mw'), { type: 'chars' });
  const chars = split.chars;
  const tl = gsap.timeline({
    scrollTrigger: {
      trigger: '.statement-pin',
      start: 'top top',
      end: '+=180%',
      pin: true,
      scrub: 0.6,
      onUpdate: (st) => showMake(Math.min(MAKES.length - 1, Math.floor(clamp((st.progress - 0.3) / 0.6) * MAKES.length))),
    },
  });
  tl.from(chars, {
    x: () => gsap.utils.random(-260, 260),
    y: () => gsap.utils.random(-200, 260),
    rotate: () => gsap.utils.random(-50, 50),
    opacity: 0,
    stagger: { each: 0.02, from: 'random' },
    duration: 0.3,
    ease: 'power3.out',
  })
    .from('.chip-slot', { scale: 0, opacity: 0, duration: 0.12, ease: 'back.out(2)' }, 0.22)
    .to({}, { duration: 0.6 });

  // The name stretches as tiles sail over it.
  const es = $('.stretch .es');
  const fly = $('.fly');
  const flyTiles = Array.from({ length: 10 }, (_, i) => {
    const el = document.createElement('div');
    el.className = 'tile';
    el.style.background = tileBg(i * 2 + 3);
    fly.appendChild(el);
    return el;
  });
  ScrollTrigger.create({
    trigger: '.stretch-pin',
    start: 'top top',
    end: '+=140%',
    pin: true,
    scrub: true,
    onUpdate: (st) => {
      const p = st.progress;
      es.textContent = 'e'.repeat(1 + Math.round(p * 14));
      const W = innerWidth;
      const H = innerHeight;
      flyTiles.forEach((el, i) => {
        const t = clamp(p * 1.6 - i * 0.06);
        // An arc from lower right, over the word, off the top left.
        const x = lerp(W * 1.05, -W * 0.15, t);
        const y = H * 0.5 - Math.sin(t * Math.PI) * H * (0.28 + (i % 3) * 0.06) - t * H * 0.12;
        const s = 56 + (i % 4) * 14;
        el.style.width = el.style.height = `${s}px`;
        el.style.transform = `translate3d(${x}px, ${y}px, 0) rotate(${(1 - t) * 40 - 20}deg)`;
        el.style.opacity = t > 0 && t < 1 ? 1 : 0;
      });
    },
  });
} else {
  $('.stretch .es').textContent = 'eee';
}

// Created after the statement pins above it, so its start accounts for their length.
if (!reduced) arch('.arch-down');

/* ---------- Craft cards: a pinned, sideways carousel ---------- */

const cards = $$('.card');
const cardsEl = $('.cards');
let craftTrigger = null;
function placeCards(p) {
  const n = cards.length;
  const cw = cards[0].offsetWidth;
  const gap = 24;
  const at = p * (n - 1);
  const x = innerWidth / 2 - cw / 2 - at * (cw + gap) + (innerWidth > 820 ? innerWidth * 0.06 : 0);
  cardsEl.style.transform = `translate3d(${x}px, 0, 0)`;
  cards.forEach((c, i) => {
    const dist = Math.abs(i - at);
    c.style.opacity = 1 - Math.min(1, dist) * 0.6;
    c.style.transform = `scale(${1 - Math.min(1, dist) * 0.06})`;
  });
}
placeCards(0);
if (!reduced) {
  craftTrigger = ScrollTrigger.create({
    trigger: '.craft-pin',
    start: 'top top',
    end: '+=200%',
    pin: true,
    scrub: 0.5,
    onUpdate: (st) => placeCards(st.progress),
  });
}
let craftIndex = 0;
$$('.craft-btns .round').forEach((btn) =>
  btn.addEventListener('click', () => {
    const n = cards.length;
    if (craftTrigger) {
      const cur = Math.round(craftTrigger.progress * (n - 1));
      const next = clamp(cur + +btn.dataset.dir, 0, n - 1);
      const y = craftTrigger.start + (next / (n - 1)) * (craftTrigger.end - craftTrigger.start);
      lenis.scrollTo(y, { duration: 1 });
    } else {
      craftIndex = clamp(craftIndex + +btn.dataset.dir, 0, n - 1);
      placeCards(craftIndex / (n - 1));
    }
  }),
);

/* ---------- Outcomes light up, the signature assembles ---------- */

const outs = $$('.out-list li');
if (!reduced) {
  ScrollTrigger.create({
    trigger: '.out-list',
    start: 'top 80%',
    end: 'bottom 45%',
    scrub: true,
    onUpdate: (st) => outs.forEach((li, i) => li.classList.toggle('on', i / outs.length < st.progress * 1.02)),
  });
  gsap
    .timeline({ scrollTrigger: { trigger: '.signature', start: 'top 70%', end: 'bottom bottom', scrub: 0.6 } })
    .from('.s1', { xPercent: -30, opacity: 0, ease: 'power2.out' }, 0)
    .from('.s2', { xPercent: 30, opacity: 0, ease: 'power2.out' }, 0.15)
    .from('.s3', { xPercent: -24, opacity: 0, ease: 'power2.out' }, 0.3);
} else {
  outs.forEach((li) => li.classList.add('on'));
}

/* ---------- Nav: scroll percentage and dark mode over dark sections ---------- */

const pct = $('.pct');
const nav = $('.nav');
const darkEls = $$('.dark');
const archUp = $('.arch-up .arch-shape');
const archDown = $('.arch-down');
const archDownShape = $('.arch-shape', archDown);
function navState() {
  const max = document.documentElement.scrollHeight - innerHeight;
  pct.textContent = `${Math.round(clamp(scrollY / Math.max(1, max)) * 100)}%`;
  const probe = 32;
  const inside = (el) => {
    const r = el.getBoundingClientRect();
    return r.top <= probe && r.bottom >= probe;
  };
  // Over the arches, the nav follows whichever colour sits under it.
  const upDark = !reduced && archUp.getBoundingClientRect().top <= probe && inside(archUp.parentElement);
  const downDark = !reduced && inside(archDown) && archDownShape.getBoundingClientRect().top > probe;
  nav.classList.toggle('on-dark', upDark || downDark || darkEls.some(inside));
}
gsap.ticker.add(navState);
navState();

/* ---------- Resize ---------- */

let rz;
addEventListener('resize', () => {
  clearTimeout(rz);
  rz = setTimeout(() => {
    layout();
    render();
    placeCards(craftTrigger ? craftTrigger.progress : craftIndex / (cards.length - 1));
    ScrollTrigger.refresh();
  }, 150);
});
document.fonts.ready.then(() => {
  layout();
  render();
  ScrollTrigger.refresh();
});
