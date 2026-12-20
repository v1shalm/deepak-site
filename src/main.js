import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { person, cases, lab, roles } from './content.js';
import { Frame, INK } from './glitch.js';
import { Hero } from './hero.js';
import { GL } from './gl.js';
import { initCases } from './caseview.js';
import { Tower } from './tower.js';
import { LabPlay } from './lab.js';

gsap.registerPlugin(ScrollTrigger, SplitText);

const $ = (sel, el = document) => el.querySelector(sel);
const $$ = (sel, el = document) => [...el.querySelectorAll(sel)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches || new URLSearchParams(location.search).get('motion') === 'reduced';
const canHover = matchMedia('(hover: hover) and (pointer: fine)').matches;
if (reduced) document.documentElement.classList.add('reduced');
const ORDER = ['magnifi', 'jove', 'roofdrp', 'biowaste', 'hodge'];
const PRIMARIES = [INK.red, INK.blue, INK.green, INK.pink, INK.orange, INK.purple, INK.sky];
const frames = [];
let lenis = null;

function rng(seed) {
  let s = (seed * 9301 + 49297) % 2147483647 || 1;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
}

/* ---------- Drawn cards for work with no screenshot ---------- */

function magnifiCard(ctx, w, h) {
  // After Deepak's own Magnifi cover: orange arcs on deep navy.
  ctx.fillStyle = '#121633';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#FF794A';
  ctx.lineWidth = w / 130;
  for (let r = w * 0.08; r < w * 1.2; r += w * 0.055) {
    ctx.beginPath();
    ctx.arc(w * 0.92, h * 1.05, r, Math.PI, Math.PI * 1.5);
    ctx.stroke();
  }
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `700 italic ${w * 0.12}px "Instrument Sans", sans-serif`;
  ctx.fillText('Magnifi', w * 0.075, h * 0.56);
}

function nameCard(name, tag) {
  return (ctx, w, h) => {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#111111';
    ctx.font = '600 72px "Instrument Sans", sans-serif';
    ctx.fillText(name, 48, h - 86);
    ctx.fillStyle = '#6b6b6b';
    ctx.font = '500 28px "Instrument Sans", sans-serif';
    ctx.fillText(tag, 50, h - 40);
  };
}

/* ---------- Playgrounds: the hero and footer collages ---------- */

function playground(canvas, statement, { lens = true, portal = false } = {}) {
  const hero = new Hero(canvas, { reduced, statement, portal });
  const state = { inside: false, down: false, lastReal: -1e9, visible: false, t: Math.random() * 100, ghost: false };
  document.fonts.ready.then(() => hero.generate());
  const local = (e) => {
    const r = canvas.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * hero.w, ((e.clientY - r.top) / r.height) * hero.h];
  };
  canvas.addEventListener('pointermove', (e) => {
    state.inside = true;
    state.lastReal = performance.now();
    hero.pointer(...local(e));
  });
  canvas.addEventListener('pointerleave', () => {
    state.inside = state.down = false;
    hero.leave();
  });
  canvas.addEventListener('pointerdown', (e) => {
    state.down = state.inside = true;
    state.lastReal = performance.now();
    hero.pointer(...local(e));
  });
  window.addEventListener('pointerup', () => (state.down = false));
  canvas.addEventListener('click', (e) => hero.scramble(...local(e)));
  new IntersectionObserver(([e]) => (state.visible = e.isIntersecting)).observe(canvas);
  const tick = (dt) => {
    if (!state.visible) return;
    // With no one at the controls, a ghost paints trails so the collage never sits still.
    const idle = performance.now() - state.lastReal > (canHover ? 2600 : 0);
    if (!reduced && idle) {
      state.ghost = true;
      state.t += dt;
      const t = state.t;
      hero.pointer(hero.w * (0.5 + 0.42 * Math.sin(t * 0.53) + 0.05 * Math.sin(t * 1.9)), hero.h * (0.5 + 0.4 * Math.sin(t * 0.71 + 1.2) + 0.05 * Math.cos(t * 2.3)), true);
    } else if (state.ghost) {
      state.ghost = false;
      hero.leave();
    }
    // Only a real pointer opens the lens; the ghost only paints.
    hero.tick(dt, { inside: lens && state.inside, down: state.down });
  };
  return { hero, tick, canvas };
}

const heroPlay = playground($('#hero-canvas'), ['Complexity in.', 'Simplicity out.']);
const footPlay = playground($('#foot-canvas'), ['deepshal99', '@gmail.com'], { portal: true });

/* ---------- Work: the scans ---------- */

const PALETTE = {
  magnifi: { dark: '#121633', light: '#ffb08f', flat: '#ff794a' },
  jove: { dark: '#14286e', light: '#d6e4ff', flat: '#5b3fc4' },
  roofdrp: { dark: '#3a0a0a', light: '#ffd8d0', flat: '#e5262a' },
  biowaste: { dark: '#0b3d33', light: '#cdf7e6', flat: '#22a246' },
  hodge: { dark: '#111111', light: '#f2f2f2', flat: '#ffe33d' },
};

// Cut the unit square into panels; each gets a treatment and a moment to resolve.
function panels(seed) {
  const rand = rng(seed);
  const out = [];
  const cut = (x, y, w, h, d) => {
    if (d === 0 || out.length > 7 || (d < 3 && rand() < 0.2)) return out.push([x, y, w, h]);
    const t = 0.3 + rand() * 0.4;
    if (w / h > 1.2 || (w / h > 0.8 && rand() < 0.5)) {
      cut(x, y, w * t, h, d - 1);
      cut(x + w * t, y, w * (1 - t), h, d - 1);
    } else {
      cut(x, y, w, h * t, d - 1);
      cut(x, y + h * t, w, h * (1 - t), d - 1);
    }
  };
  cut(0, 0, 1, 1, 4);
  const order = out.map((_, i) => i).sort(() => rand() - 0.5);
  return out.slice(0, 10).map((r, i) => ({ r, k: Math.floor(rand() * 7), rev: 0.06 + (order.indexOf(i) / out.length) * 0.88 }));
}

const codeFor = (c) => {
  const lines = [`// ${c.name}`, ...c.meta.slice(0, 2).map(([k, v]) => `// ${k.toLowerCase()}: ${v}`), `scan.load("${c.name.toLowerCase().replace(/\s/g, '-')}");`, ''];
  c.decisions.forEach(([t], i) => lines.push(`// ${String(i + 1).padStart(2, '0')} ${t}`, `decide(${i + 1});`));
  lines.push('', ...c.outcomes.map(([v, l]) => `// ${v} ${l}`), 'render(simplicity);');
  return lines;
};

const pct = (v) => {
  const m = String(v).match(/(\d+)(?:[–-](\d+))?%/);
  return m ? Math.min(100, +(m[2] || m[1])) : null;
};

const arrow = (down) => `<svg viewBox="0 0 20 26" aria-hidden="true"><path d="${down ? 'M10 24 L18 14 H13 V2 H7 V14 H2 Z' : 'M10 2 L18 12 H13 V24 H7 V12 H2 Z'}"/></svg>`;

$('#work').innerHTML = ORDER.map((id, n) => {
  const c = cases[id];
  const when = c.meta.find(([k]) => k === 'Dates' || k === 'Year')?.[1];
  const rand = rng(40 + n * 13);
  const dots = Array.from({ length: 11 }, () => `<i class="hud-dot" style="left:${18 + rand() * 64}%;top:${16 + rand() * 66}%"></i>`).join('');
  const rows = [
    ['Role', c.meta.find(([k]) => k === 'Role')?.[1]],
    ...c.outcomes.slice(0, 2).map(([v, l]) => [l, v]),
  ]
    .filter(([, v]) => v)
    .map(([label, value], i) => {
      const p = pct(value);
      return `<li${i === 0 ? ' class="txt"' : ''}><span class="rk">${label}</span><span class="rv">${value}</span>${p !== null ? `<span class="bar"><b style="width:${p}%;background:${[INK.pink, INK.red, '#b6e83a', INK.blue][i % 4]}"></b></span>` : ''}</li>`;
    })
    .join('');
  return `<section class="scan${n % 2 ? ' flip' : ''}" id="${id}" aria-labelledby="st-${id}">
    <div class="scan-stage">
      <pre class="scan-code" aria-hidden="true">${codeFor(c).map((l) => `<span>${l.replace(/</g, '&lt;') || ' '}</span>`).join('\n')}</pre>
      <div class="scan-frame" data-scan="${id}" role="img" aria-label="${c.cover ? `${c.name} cover image` : `${c.name} title card`}">
        <div class="scan-ruler" aria-hidden="true">${[1, 2, 3, 4, 5].map((v) => `<span>${v}.0</span>`).join('')}</div>
        <div class="hud" aria-hidden="true">
          <div class="hud-arrows up">${arrow(false).repeat(3)}</div>
          <div class="hud-box"><i></i><i></i><i></i><i></i></div>
          ${dots}
          <div class="hud-arrows down">${arrow(true).repeat(3)}</div>
        </div>
      </div>
      <div class="scan-side">
        <div class="scan-info">
          <p class="scan-meta">${String(n + 1).padStart(2, '0')} · ${c.name}${when ? `, ${when}` : ''}</p>
          <h3 id="st-${id}">${c.title}</h3>
          <p class="scan-summary">${c.summary}</p>
          <button class="text-btn" type="button" data-open="${id}">Read the ${c.name} case</button>
        </div>
        <ul class="scan-rows">${rows}</ul>
      </div>
      <p class="scan-title" aria-hidden="true">${c.name}</p>
    </div>
  </section>`;
}).join('');

/* ---------- About: the career tower ---------- */

const chronological = [...roles].reverse();
const roleText = ([co, role, dates]) => `${co} · ${role} · ${dates}`;
const towerItems = [
  { text: roleText(chronological[0]), role: 0 },
  { text: 'Design craft' },
  { text: roleText(chronological[1]), role: 1 },
  { text: 'Product thinking' },
  { text: roleText(chronological[2]), role: 2 },
  { text: 'Building with AI' },
  { text: roleText(chronological[3]), role: 3 },
  { text: 'Deepak Maurya · Mumbai' },
];
const tower = new Tower($('#tower'), { items: towerItems, reduced });
// The bands are drawn in Instrument Sans: redraw them once the font is ready.
document.fonts.ready.then(() => tower.refreshText());
let towerVisible = false;
new IntersectionObserver(([e]) => (towerVisible = e.isIntersecting)).observe($('#tower'));
$('#tl-years').innerHTML = chronological.map(([, , dates]) => `<li>${dates.slice(4, 8)}</li>`).join('');
$('#roles-list').innerHTML = chronological.map(([co, role, dates]) => `<li>${co}, ${role}, ${dates}</li>`).join('');
let shownRole = -1;
function showRole(i) {
  if (i === shownRole) return;
  shownRole = i;
  tower.active = i;
  const [co, role, dates] = chronological[Math.max(0, i)];
  $('#tl-co').textContent = co;
  $('#tl-role').textContent = role;
  $('#tl-dates').textContent = dates;
  $$('#tl-years li').forEach((li, n) => li.classList.toggle('on', n === i));
}
showRole(0);

/* ---------- Lab: a physics playground ---------- */

const labFields = [INK.red, INK.green, INK.blue];
const STICKERS = [
  `<svg viewBox="0 0 100 100"><path d="M50 4 61 38 97 38 68 59 79 94 50 73 21 94 32 59 3 38 39 38Z" fill="${INK.pink}"/></svg>`,
  `<svg viewBox="0 0 100 100"><g fill="${INK.blue}"><circle cx="50" cy="50" r="22"/><circle cx="50" cy="20" r="17"/><circle cx="50" cy="80" r="17"/><circle cx="20" cy="50" r="17"/><circle cx="80" cy="50" r="17"/></g></svg>`,
  `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="40" fill="none" stroke="#3a9bb0" stroke-width="7" stroke-linecap="round" stroke-dasharray="0 15"/></svg>`,
  `<svg viewBox="0 0 100 100"><path d="M50 8 94 88 6 88Z" fill="${INK.yellow}"/></svg>`,
  `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="46" fill="${INK.orange}"/></svg>`,
  `<svg viewBox="0 0 100 100"><path d="M50 4 61 38 97 38 68 59 79 94 50 73 21 94 32 59 3 38 39 38Z" fill="#111"/></svg>`,
  `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="46" fill="${INK.purple}"/></svg>`,
];
const STICKER_SHAPE = ['circle', 'circle', 'circle', 'box', 'circle', 'circle', 'circle'];

const bodiesEl = $('#lab-bodies');
bodiesEl.innerHTML =
  [...'Beyond the brief.']
    .filter((ch) => ch !== ' ')
    .map((ch) => `<span class="lab-letter" aria-hidden="true">${ch}</span>`)
    .join('') +
  lab
    .map(
      (p, i) => `<article class="lab-card">
        <div class="lab-frame" data-lab="${i}" aria-hidden="true"></div>
        <div class="lab-card-text"><h3>${p.name}</h3><p class="lab-tag">${p.tag}</p><p>${p.body}</p>${
          p.href ? `<a class="text-btn" href="${p.href}" target="_blank" rel="noopener">Play ${p.name}</a>` : ''
        }</div>
      </article>`,
    )
    .join('') +
  STICKERS.map((svg, i) => `<span class="lab-sticker s${i}" aria-hidden="true">${svg}</span>`).join('');

$$('[data-lab]').forEach((el) => {
  const i = +el.dataset.lab;
  const fr = new Frame(el, { recipe: 'field', field: labFields[i], cleanDraw: nameCard(lab[i].name, lab[i].tag), seed: 200 + i * 11 });
  fr.lab = true;
  frames.push(fr);
  const card = el.closest('.lab-card');
  if (canHover) {
    card.addEventListener('pointerenter', () => fr.setTarget(0));
    card.addEventListener('pointerleave', () => fr.setTarget(1));
  }
});

let labPlay = null;
let labVisible = false;
new IntersectionObserver(([e]) => (labVisible = e.isIntersecting)).observe($('#lab-stage'));
if (!reduced) {
  document.fonts.ready.then(() => {
    labPlay = new LabPlay($('#lab-stage'));
    $$('.lab-letter').forEach((el) => labPlay.add(el, 'box', { bounce: 0.25, density: 0.002 }));
    $$('.lab-card').forEach((el) => labPlay.add(el, 'box', { bounce: 0.2, density: 0.0012, upright: true }));
    $$('.lab-sticker').forEach((el, i) => labPlay.add(el, STICKER_SHAPE[i], { bounce: 0.6 }));
    ScrollTrigger.create({ trigger: '.lab', start: 'top 55%', once: true, onEnter: () => labPlay.drop() });
  });
  $('#lab-drop').addEventListener('click', () => labPlay?.drop());
} else {
  document.documentElement.classList.add('lab-static');
}

/* ---------- Visibility ---------- */

const io = new IntersectionObserver(
  (entries) => {
    for (const e of entries) {
      const fr = frames.find((f) => f.el === e.target);
      if (fr) fr.visible = e.isIntersecting;
    }
  },
  { rootMargin: '200px' },
);
frames.forEach((f) => io.observe(f.el));

/* ---------- WebGL layer ---------- */

let gl = null;
const planeFor = new Map();
try {
  gl = new GL({ reduced });
  document.documentElement.classList.add('gl-on');
  planeFor.set(heroPlay.canvas, gl.add(heroPlay.canvas, heroPlay.canvas, { seed: 7 }));
  planeFor.set(footPlay.canvas, gl.add(footPlay.canvas, footPlay.canvas, { seed: 13 }));
  frames.forEach((f, i) => !f.lab && planeFor.set(f.el, gl.add(f.el, f.canvas, { seed: 11 + i * 3.7, hover: 1, frame: f })));
  $$('[data-scan]').forEach((el, n) => {
    const id = el.dataset.scan;
    let src = cases[id].cover;
    if (!src) {
      const c = document.createElement('canvas');
      c.width = 1600;
      c.height = 900;
      magnifiCard(c.getContext('2d'), 1600, 900);
      document.fonts.ready.then(() => {
        magnifiCard(c.getContext('2d'), 1600, 900);
        const p = planeFor.get(el);
        if (p) p.tex.needsUpdate = true;
      });
      src = c;
    }
    planeFor.set(el, gl.addScan(el, src, { rects: panels(90 + n * 17), ...PALETTE[id], seed: n * 5 }));
  });
} catch (err) {
  console.warn('WebGL layer off:', err);
  gl = null;
}

/* ---------- Smooth scroll on GSAP's clock ---------- */

if (!reduced) {
  lenis = new Lenis({ lerp: 0.085, wheelMultiplier: 0.95, autoRaf: false });
  lenis.on('scroll', ScrollTrigger.update);
}
const casesView = initCases({ cases, order: ORDER, getLenis: () => lenis });

document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="#"]');
  if (a && a.getAttribute('href').length > 1 && !a.getAttribute('href').startsWith('#/')) {
    const target = document.querySelector(a.getAttribute('href'));
    if (target) {
      e.preventDefault();
      if (lenis) lenis.scrollTo(target, { duration: 1.8, easing: (t) => 1 - Math.pow(1 - t, 4) });
      else target.scrollIntoView();
    }
  }
  const open = e.target.closest('[data-open]');
  if (open) casesView.open(open.dataset.open, open);
  const copy = e.target.closest('[data-copy]');
  if (copy) {
    navigator.clipboard?.writeText(copy.dataset.copy).then(() => {
      const label = copy.textContent;
      copy.textContent = 'Email copied';
      setTimeout(() => (copy.textContent = label), 1800);
    });
  }
});
$('#to-top').addEventListener('click', () => (lenis ? lenis.scrollTo(0, { duration: 2.6, easing: (t) => 1 - Math.pow(1 - t, 4) }) : window.scrollTo({ top: 0 })));

let labShakeT = 0;
gsap.ticker.lagSmoothing(0);
gsap.ticker.add((time, deltaMs) => {
  const dt = Math.min(0.05, deltaMs / 1000);
  lenis?.raf(time * 1000);
  heroPlay.tick(dt);
  footPlay.tick(dt);
  for (const f of frames) f.tick(dt, reduced);
  if (towerVisible) tower.tick(dt);
  if (labPlay && labVisible) {
    labPlay.step(dt);
    const v = lenis ? lenis.velocity : 0;
    labShakeT -= dt;
    if (Math.abs(v) > 22 && labShakeT <= 0) {
      labPlay.shake(Math.sign(v) * Math.min(14, Math.abs(v) / 4));
      labShakeT = 0.18;
    }
  }
  gl?.render(dt, lenis ? lenis.velocity : 0);
});

/* ---------- Choreography ---------- */

const mm = gsap.matchMedia();
mm.add('(prefers-reduced-motion: no-preference)', () => {
  if (reduced) {
    $$('[data-scan]').forEach((el) => planeFor.get(el) && (planeFor.get(el).prog = 1));
    return;
  }
  const cleanups = [];
  const burst = (chars, spread = 1) => ({
    opacity: 0,
    x: () => gsap.utils.random(-400, 400) * spread,
    y: () => gsap.utils.random(-260, 260) * spread,
    rotation: () => gsap.utils.random(-160, 160),
    scale: () => gsap.utils.random(0.3, 2.6),
    color: () => gsap.utils.random(PRIMARIES),
  });

  // Hero: the collage holds still while you scroll, breaks into pixels, strips and
  // dropped blocks, and the line assembles out of scattered coloured letters.
  const heroPlane = planeFor.get(heroPlay.canvas);
  const hsplit = SplitText.create($('#hero-statement h2'), { type: 'chars,words' });
  cleanups.push(() => hsplit.revert());
  gsap
    .timeline({ scrollTrigger: { trigger: '.hero', start: 'top top', end: '+=160%', pin: true, scrub: 0.8 } })
    .to('.hero-foot', { opacity: 0, y: -30, duration: 0.2, ease: 'power1.in' }, 0)
    .to(heroPlane ?? {}, { breakAmt: 1, duration: 0.6, ease: 'power2.in' }, 0.05)
    .fromTo(hsplit.chars, burst(hsplit.chars, 1.4), { opacity: 1, x: 0, y: 0, rotation: 0, scale: 1, duration: 0.55, ease: 'power3.out', stagger: { each: 0.012, from: 'random' } }, 0.3)
    .to(hsplit.chars, { color: '#111111', duration: 0.08, stagger: { each: 0.006, from: 'random' } }, 0.86)
    .fromTo('#hero-statement p', { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.15 }, 0.9);

  // Work: each scan pins. Panels reshuffle their treatments as you scroll, the detector
  // locks on, the decisions type out as code, then the panels resolve one by one.
  $$('.scan').forEach((section) => {
    const frameEl = $('.scan-frame', section);
    const plane = planeFor.get(frameEl);
    const chars = SplitText.create($('.scan-title', section), { type: 'chars' }).chars;
    const lines = $$('.scan-code span', section);
    const proxy = { shuffle: 0, prog: 0 };
    const sync = () => {
      if (!plane) return;
      plane.shuffle = Math.floor(proxy.shuffle);
      plane.prog = proxy.prog;
    };
    gsap
      .timeline({ scrollTrigger: { trigger: section, start: 'top top', end: '+=110%', pin: true, scrub: 0.4 } })
      .fromTo(frameEl, { scale: 0.82, rotation: section.classList.contains('flip') ? 3 : -3 }, { scale: 1, rotation: 0, duration: 0.3, ease: 'expo.out' }, 0)
      .fromTo(proxy, { shuffle: 0 }, { shuffle: 9, duration: 0.5, ease: 'none', onUpdate: sync }, 0)
      .fromTo($('.hud-box', section), { scale: 1.6, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.12, ease: 'expo.out' }, 0.06)
      .fromTo($$('.hud-box i', section), { scale: 0 }, { scale: 1, duration: 0.08, stagger: 0.02, ease: 'back.out(4)' }, 0.12)
      .fromTo($$('.hud-arrows svg', section), { opacity: 0, y: (i) => (i < 3 ? -24 : 24) }, { opacity: 1, y: 0, duration: 0.1, stagger: 0.015 }, 0.14)
      .fromTo($$('.hud-dot', section), { scale: 0 }, { scale: 1, duration: 0.06, stagger: { each: 0.012, from: 'random' }, ease: 'back.out(5)' }, 0.18)
      .fromTo(lines, { opacity: 0, x: -14 }, { opacity: 1, x: 0, duration: 0.04, stagger: 0.012 }, 0.12)
      .fromTo($$('.scan-rows li', section), { opacity: 0, x: 40 }, { opacity: 1, x: 0, duration: 0.1, stagger: 0.04, ease: 'expo.out' }, 0.24)
      .fromTo($$('.scan-rows .bar b', section), { scaleX: 0 }, { scaleX: 1, duration: 0.18, stagger: 0.04, ease: 'power3.out' }, 0.3)
      .fromTo(chars, burst(chars, 0.8), { opacity: 1, x: 0, y: 0, rotation: 0, scale: 1, color: '#111111', duration: 0.28, ease: 'expo.out', stagger: { each: 0.008, from: 'random' } }, 0.26)
      .fromTo(proxy, { prog: 0 }, { prog: 1, duration: 0.42, ease: 'none', onUpdate: sync }, 0.46)
      .fromTo($('.scan-info', section), { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 0.16, ease: 'expo.out' }, 0.56)
      .to($$('.hud-dot, .hud-arrows svg', section), { scale: 0, opacity: 0, duration: 0.08, stagger: { each: 0.008, from: 'random' } }, 0.84)
      .to($('.hud-box', section), { opacity: 0.25, duration: 0.08 }, 0.9);
  });

  // About: the section pins on its blue field. The discs fly in and stack, then the
  // timeline scrubs his roles; the active disc pushes out of the tower.
  const tl = { a: 0, s: 0 };
  gsap
    .timeline({ scrollTrigger: { trigger: '.about-stage', start: 'top top', end: '+=230%', pin: true, scrub: 0.5 } })
    .fromTo(tl, { a: 0 }, { a: 1, duration: 0.35, ease: 'none', onUpdate: () => (tower.assemble = tl.a) }, 0)
    .fromTo(
      tl,
      { s: 0 },
      {
        s: 1,
        duration: 0.6,
        ease: 'none',
        onUpdate: () => {
          showRole(Math.min(3, Math.floor(tl.s * 4)));
          $('#tl-fill').style.transform = `scaleX(${tl.s})`;
          $('#tl-thumb').style.left = `${tl.s * 100}%`;
        },
      },
      0.38,
    );
  const aboutSplit = SplitText.create('#t-about', { type: 'chars' });
  cleanups.push(() => aboutSplit.revert());
  gsap.from(aboutSplit.chars, {
    ...burst(aboutSplit.chars, 0.5),
    stagger: { each: 0.03, from: 'random' },
    ease: 'expo.out',
    scrollTrigger: { trigger: '.about', start: 'top 85%', end: 'top 20%', scrub: 0.5 },
  });

  // Footer: the line bursts in as the collage comes up.
  const footSplit = SplitText.create('#t-contact', { type: 'words,chars' });
  cleanups.push(() => footSplit.revert());
  gsap.from(footSplit.chars, {
    ...burst(footSplit.chars),
    stagger: { each: 0.01, from: 'random' },
    ease: 'expo.out',
    scrollTrigger: { trigger: '.foot', start: 'top 80%', end: 'top 20%', scrub: 0.5 },
  });

  return () => cleanups.forEach((fn) => fn());
});

/* ---------- Resize and clock ---------- */

let resizeTimer;
window.addEventListener('resize', () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => {
    frames.forEach((f) => f.ready && f.resize());
    heroPlay.hero.resize();
    footPlay.hero.resize();
    tower.resize();
    labPlay?.resize();
    gl?.resize();
    ScrollTrigger.refresh();
  }, 150);
});
document.fonts.ready.then(() => ScrollTrigger.refresh());

const clock = $('#clock');
const fmt = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: person.timeZone });
const tickClock = () => (clock.textContent = `${person.city} ${fmt.format(new Date())}`);
tickClock();
setInterval(tickClock, 15000);

if (!canHover) $('.how').textContent = 'Drag across it to clear it. Tap to rebuild it.';
