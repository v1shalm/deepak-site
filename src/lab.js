// The Lab as a physics playground. Letters, build cards and stickers are rigid bodies:
// they rain in, pile up, and can be grabbed and flung. Fast scrolling shakes the room.
import Matter from 'matter-js';

const { Engine, Bodies, Body, Composite, Constraint } = Matter;

export class LabPlay {
  constructor(stage) {
    this.stage = stage;
    this.engine = Engine.create({ gravity: { x: 0, y: 1.15 } });
    this.world = this.engine.world;
    this.items = [];
    this.walls = [];
    this.drag = null;
    this.dropped = false;
    this.resize();

    window.addEventListener('pointermove', (e) => this.move(e));
    window.addEventListener('pointerup', () => this.release());
    window.addEventListener('pointercancel', () => {
      this.wasDragged = true;
      this.release();
    });
  }

  local(e) {
    const r = this.stage.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }

  // Register an element as a body. kind: 'box' or 'circle'.
  add(el, kind = 'box', opts = {}) {
    const w = el.offsetWidth;
    const h = el.offsetHeight;
    const common = { restitution: opts.bounce ?? 0.35, friction: 0.5, frictionAir: 0.012, density: opts.density ?? 0.0018 };
    const body = kind === 'circle' ? Bodies.circle(-999, -999, Math.max(w, h) / 2, common) : Bodies.rectangle(-999, -999, w, h, { ...common, chamfer: { radius: Math.min(w, h) * 0.08 } });
    Body.setStatic(body, true);
    Composite.add(this.world, body);
    const item = { el, body, w, h, upright: !!opts.upright };
    el.style.position = 'absolute';
    el.style.left = '0';
    el.style.top = '0';
    el.style.visibility = 'hidden';
    el.addEventListener('pointerdown', (e) => this.grab(e, item));
    // A link or button inside a body still works on a plain click.
    el.addEventListener('click', (e) => {
      if (this.wasDragged) {
        e.preventDefault();
        e.stopPropagation();
      }
    }, true);
    this.items.push(item);
    return item;
  }

  resize() {
    const W = this.stage.clientWidth;
    const H = this.stage.clientHeight;
    this.W = W;
    this.H = H;
    if (this.walls.length) Composite.remove(this.world, this.walls);
    const t = 200;
    this.walls = [
      Bodies.rectangle(W / 2, H + t / 2, W * 3, t, { isStatic: true }),
      Bodies.rectangle(-t / 2, H / 2 - H, t, H * 4, { isStatic: true }),
      Bodies.rectangle(W + t / 2, H / 2 - H, t, H * 4, { isStatic: true }),
    ];
    Composite.add(this.world, this.walls);
  }

  // Rain everything in from above the stage, staggered.
  drop() {
    this.dropped = true;
    const order = [...this.items].sort(() => Math.random() - 0.5);
    order.forEach((it, i) => {
      const x = it.w / 2 + Math.random() * Math.max(1, this.W - it.w);
      const y = -it.h - i * 40 - Math.random() * 60;
      Body.setStatic(it.body, false);
      Body.setPosition(it.body, { x, y });
      Body.setAngle(it.body, (Math.random() - 0.5) * (it.upright ? 0.5 : 1.2));
      Body.setVelocity(it.body, { x: (Math.random() - 0.5) * 4, y: 0 });
      Body.setAngularVelocity(it.body, (Math.random() - 0.5) * (it.upright ? 0.04 : 0.15));
      it.el.style.visibility = 'visible';
    });
  }

  grab(e, item) {
    if (!this.dropped || e.button > 0) return;
    const p = this.local(e);
    const b = item.body;
    // Attach at the grabbed point, in the body's own frame.
    const dx = p.x - b.position.x;
    const dy = p.y - b.position.y;
    const c = Math.cos(-b.angle);
    const s = Math.sin(-b.angle);
    const constraint = Constraint.create({ pointA: p, bodyB: b, pointB: { x: dx * c - dy * s, y: dx * s + dy * c }, stiffness: 0.18, damping: 0.08, length: 0 });
    Composite.add(this.world, constraint);
    this.drag = { constraint, start: p, item };
    this.wasDragged = false;
    item.el.classList.add('is-held');
    e.preventDefault();
  }

  move(e) {
    if (!this.drag) return;
    const p = this.local(e);
    this.drag.constraint.pointA = p;
    if (Math.hypot(p.x - this.drag.start.x, p.y - this.drag.start.y) > 6) this.wasDragged = true;
  }

  release() {
    if (!this.drag) return;
    Composite.remove(this.world, this.drag.constraint);
    // A tap without a drag kicks the piece into the air.
    if (!this.wasDragged) {
      const b = this.drag.item.body;
      Body.setVelocity(b, { x: (Math.random() - 0.5) * 10, y: -14 - Math.random() * 6 });
      Body.setAngularVelocity(b, (Math.random() - 0.5) * 0.3);
    }
    this.drag.item.el.classList.remove('is-held');
    this.drag = null;
    // Clear after the click event that follows this pointerup.
    setTimeout(() => (this.wasDragged = false), 0);
  }

  // A fast scroll throws everything upward a little.
  shake(v) {
    if (!this.dropped) return;
    for (const it of this.items) {
      Body.setVelocity(it.body, { x: it.body.velocity.x + (Math.random() - 0.5) * v * 0.6, y: it.body.velocity.y - Math.abs(v) * (0.5 + Math.random() * 0.5) });
      Body.setAngularVelocity(it.body, it.body.angularVelocity + (Math.random() - 0.5) * 0.08 * Math.abs(v));
    }
  }

  step(dt) {
    if (!this.dropped) return;
    // Cards right themselves when they come to rest, so you can still read them.
    for (const it of this.items) {
      if (!it.upright || (this.drag && this.drag.item === it)) continue;
      const a = Math.atan2(Math.sin(it.body.angle), Math.cos(it.body.angle));
      if (it.body.speed < 6) Body.setAngularVelocity(it.body, it.body.angularVelocity * 0.96 - a * 0.004);
    }
    Engine.update(this.engine, Math.min(1000 / 30, dt * 1000));
    // Anything that escapes the room drops back in from the top.
    for (const it of this.items) {
      const { x, y } = it.body.position;
      if (x < -it.w || x > this.W + it.w || y > this.H + it.h) {
        Body.setPosition(it.body, { x: Math.min(this.W - it.w / 2, Math.max(it.w / 2, x)), y: -it.h });
        Body.setVelocity(it.body, { x: 0, y: 2 });
      }
    }
    for (const it of this.items) {
      const { x, y } = it.body.position;
      it.el.style.transform = `translate3d(${x - it.w / 2}px, ${y - it.h / 2}px, 0) rotate(${it.body.angle}rad)`;
    }
  }
}
