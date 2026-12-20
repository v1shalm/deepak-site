// The WebGL layer. Every visual on the page (the hero collage and each frame) is a
// 2D canvas; this layer mirrors each one as a plane pinned to its place in the page
// and adds what 2D can't: planes bend and tear with scroll speed, split into
// primaries, drop out in blocks, and a liquid trail from the cursor smears it all.
import * as THREE from 'three';

const quadVert = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

const trailFrag = /* glsl */ `
  uniform sampler2D tPrev;
  uniform vec2 uMouse;
  uniform vec2 uMove;
  uniform float uAspect;
  uniform float uDecay;
  uniform float uRadius;
  varying vec2 vUv;
  void main() {
    vec4 p = texture2D(tPrev, vUv);
    p.xyz *= uDecay;
    vec2 d = vUv - uMouse;
    d.x *= uAspect;
    float s = exp(-dot(d, d) / (uRadius * uRadius));
    p.xy += uMove * s;
    p.z = max(p.z, s * clamp(length(uMove) * 40.0, 0.0, 1.0));
    gl_FragColor = vec4(clamp(p.xy, -1.0, 1.0), clamp(p.z, 0.0, 1.0), 1.0);
  }
`;

const postFrag = /* glsl */ `
  uniform sampler2D tScene;
  uniform sampler2D tTrail;
  uniform float uTime;
  uniform float uVel;
  uniform vec2 uRes;
  varying vec2 vUv;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  void main() {
    vec4 tr = texture2D(tTrail, vUv);
    // The cursor's trail smears the page like a wet finger through paint.
    vec2 uv = vUv - tr.xy * 0.09;
    // Fast scrolling tears thin horizontal bands of the whole screen.
    float v = abs(uVel);
    v = v < 0.03 ? 0.0 : v;
    float band = floor(vUv.y * uRes.y / 6.0);
    float h = hash(vec2(band, floor(uTime * 18.0)));
    uv.x += step(1.0 - v * 0.55, h) * (hash(vec2(band * 3.1, uTime)) - 0.5) * 0.08 * v;
    float split = length(tr.xy) * 0.035 + v * 0.006;
    vec4 c = texture2D(tScene, uv);
    vec4 r = texture2D(tScene, uv + vec2(split, 0.0));
    vec4 b = texture2D(tScene, uv - vec2(split, split * 0.4));
    c.r = r.r;
    c.b = b.b;
    c.a = max(c.a, max(r.a, b.a));
    // Fine film grain over everything the GL layer draws.
    c.rgb += (hash(vUv * uRes + fract(uTime) * 113.0) - 0.5) * 0.06 * c.a;
    gl_FragColor = c;
  }
`;

const planeVert = /* glsl */ `
  uniform float uVel;
  uniform float uTime;
  uniform vec2 uMouse;
  uniform float uHover;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    vec3 p = position;
    // Planes bow with scroll speed, like paper caught in a draught.
    p.y += sin(uv.x * 3.14159) * uVel * 0.09;
    p.x += sin(uv.y * 3.14159) * uVel * 0.015;
    // And push outward under the cursor, like a thumb pressed into the print.
    vec2 away = uv - uMouse;
    float d = length(away);
    p.xy += (away / max(d, 0.001)) * exp(-d * d * 22.0) * uHover * 0.035;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;

const planeFrag = /* glsl */ `
  uniform sampler2D uTex;
  uniform float uVel;
  uniform float uTime;
  uniform vec2 uRes;
  uniform float uBreak;
  uniform float uTear;
  uniform float uSeed;
  varying vec2 vUv;
  float hash(float n) { return fract(sin(n) * 43758.5453); }
  float hash2(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  void main() {
    vec2 uv = vUv;
    float v = abs(uVel);
    v = v < 0.03 ? 0.0 : v;
    float shake = clamp(v * 1.4 + uBreak * 0.9 + uTear, 0.0, 1.0);
    // Bands tear sideways, more of them the faster you scroll.
    float bands = 46.0 + uBreak * 40.0;
    float b = floor(uv.y * bands);
    float h = hash(b + uSeed + floor(uTime * 14.0));
    float tear = step(1.0 - shake * 0.7, h);
    uv.x += tear * (hash(b * 7.13 + floor(uTime * 22.0)) - 0.5) * (0.08 * v + 0.35 * uBreak + 0.5 * uTear);
    // Break steps the image into ever bigger pixels.
    float px = 1.0 + pow(uBreak, 1.6) * 46.0;
    if (px > 1.5) {
      vec2 cell = px / uRes;
      uv = (floor(uv / cell) + 0.5) * cell;
    }
    float sp = 0.006 * v + 0.012 * uBreak + 0.02 * uTear;
    vec4 c = texture2D(uTex, uv);
    c.r = texture2D(uTex, uv + vec2(sp, 0.0)).r;
    c.b = texture2D(uTex, uv - vec2(sp, 0.0)).b;
    // Blocks drop out to the white page as it breaks apart.
    vec2 blk = floor(vUv * uRes / 26.0);
    if (hash2(blk + uSeed) < uBreak * 1.15 - 0.12) discard;
    if (uv.x < 0.0 || uv.x > 1.0) discard;
    gl_FragColor = vec4(c.rgb, 1.0);
  }
`;


// The scanner: one image cut into panels, each run through a different print or
// screen treatment, resolving panel by panel to the clean screenshot.
const scanFrag = /* glsl */ `
  uniform sampler2D uTex;
  uniform vec2 uRes;
  uniform vec2 uImg;
  uniform float uProg;
  uniform float uTime;
  uniform float uShuffle;
  uniform float uVel;
  uniform vec3 uDark;
  uniform vec3 uLight;
  uniform vec3 uFlat;
  uniform vec4 uR[10];
  uniform float uK[10];
  uniform float uRev[10];
  varying vec2 vUv;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  float luma(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }
  vec2 cover(vec2 uv) {
    float pa = uRes.x / uRes.y;
    float ia = uImg.x / uImg.y;
    vec2 s = pa > ia ? vec2(1.0, ia / pa) : vec2(pa / ia, 1.0);
    return (uv - 0.5) * s + 0.5;
  }
  vec3 img(vec2 uv) { return texture2D(uTex, cover(uv)).rgb; }
  float bayer(vec2 p) {
    vec2 q = mod(floor(p), 4.0);
    float i = q.x + q.y * 4.0;
    float b = 0.0;
    if (i < 1.0) b = 0.0; else if (i < 2.0) b = 8.0; else if (i < 3.0) b = 2.0; else if (i < 4.0) b = 10.0;
    else if (i < 5.0) b = 12.0; else if (i < 6.0) b = 4.0; else if (i < 7.0) b = 14.0; else if (i < 8.0) b = 6.0;
    else if (i < 9.0) b = 3.0; else if (i < 10.0) b = 11.0; else if (i < 11.0) b = 1.0; else if (i < 12.0) b = 9.0;
    else if (i < 13.0) b = 15.0; else if (i < 14.0) b = 7.0; else if (i < 15.0) b = 13.0; else b = 5.0;
    return (b + 0.5) / 16.0;
  }
  vec3 treat(float k, vec2 uv, vec2 px) {
    vec3 c = img(uv);
    float l = luma(c);
    if (k < 0.5) {
      // Halftone dots in the project's two inks.
      float cell = 7.0;
      vec2 g = px / cell;
      vec2 cuv = (floor(g) + 0.5) * cell / uRes;
      float L = luma(img(cuv));
      return length(fract(g) - 0.5) < (1.0 - L) * 0.72 ? uDark : uLight;
    }
    if (k < 1.5) {
      // Big grey pixels.
      float cell = 24.0;
      vec2 cuv = (floor(px / cell) + 0.5) * cell / uRes;
      return vec3(floor(luma(img(cuv)) * 6.0) / 6.0);
    }
    if (k < 2.5) {
      // One-bit ordered dither.
      vec2 cuv = (floor(px / 2.0) + 0.5) * 2.0 / uRes;
      return luma(img(cuv)) > bayer(px / 2.0) ? uLight : uDark;
    }
    if (k < 3.5) {
      // Duotone.
      return mix(uDark, uLight, smoothstep(0.12, 0.92, l));
    }
    if (k < 4.5) {
      // Colour-split screen with scanlines.
      float s = 0.007;
      vec3 col = vec3(luma(img(uv + vec2(s, 0.0))), l, luma(img(uv - vec2(s, 0.0))));
      return col * (0.72 + 0.28 * step(0.5, fract(px.y / 3.0)));
    }
    if (k < 5.5) {
      // A flat block of colour.
      return uFlat;
    }
    // Line halftone: line thickness follows tone, like a surveillance print.
    float f = fract(px.y / 5.0);
    return f < (1.0 - l) * 0.95 ? vec3(0.07) : vec3(0.95);
  }
  void main() {
    vec2 uv = vUv;
    vec2 px = uv * uRes;
    int idx = 0;
    for (int j = 0; j < 10; j++) {
      vec4 r = uR[j];
      if (r.z > 0.0 && uv.x >= r.x && uv.x < r.x + r.z && uv.y >= r.y && uv.y < r.y + r.w) idx = j;
    }
    float k = 0.0;
    float rev = 0.0;
    for (int j = 0; j < 10; j++) {
      if (j == idx) {
        k = mod(uK[j] + uShuffle, 7.0);
        rev = uRev[j];
      }
    }
    vec3 col = uProg > rev ? img(uv) : treat(floor(k), uv, px);
    col += (hash(px + fract(uTime) * 91.0) - 0.5) * 0.07;
    gl_FragColor = vec4(col, 1.0);
  }
`;

export class GL {
  constructor({ reduced }) {
    this.reduced = reduced;
    this.canvas = document.createElement('canvas');
    this.canvas.className = 'gl';
    this.canvas.setAttribute('aria-hidden', 'true');
    document.body.prepend(this.canvas);
    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, alpha: true, antialias: false, premultipliedAlpha: true });
    this.renderer.setClearColor(0x000000, 0);
    // Canvas pixels pass straight through, untouched by colour management.
    this.scene = new THREE.Scene();
    this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, -1000, 1000);
    this.planes = [];
    this.time = 0;
    this.vel = 0;
    this.mouse = { x: 0.5, y: 0.5, px: 0.5, py: 0.5, moved: false };

    const quad = new THREE.PlaneGeometry(2, 2);
    this.quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.trailMat = new THREE.ShaderMaterial({
      vertexShader: quadVert,
      fragmentShader: trailFrag,
      uniforms: { tPrev: { value: null }, uMouse: { value: new THREE.Vector2(0.5, 0.5) }, uMove: { value: new THREE.Vector2() }, uAspect: { value: 1 }, uDecay: { value: 0.95 }, uRadius: { value: 0.07 } },
    });
    this.trailScene = new THREE.Scene();
    this.trailScene.add(new THREE.Mesh(quad, this.trailMat));
    this.postMat = new THREE.ShaderMaterial({
      vertexShader: quadVert,
      fragmentShader: postFrag,
      uniforms: { tScene: { value: null }, tTrail: { value: null }, uTime: { value: 0 }, uVel: { value: 0 }, uRes: { value: new THREE.Vector2() } },
      transparent: true,
    });
    this.postScene = new THREE.Scene();
    this.postScene.add(new THREE.Mesh(quad, this.postMat));

    window.addEventListener('pointermove', (e) => {
      this.mouse.x = e.clientX / window.innerWidth;
      this.mouse.y = 1 - e.clientY / window.innerHeight;
      this.mouse.moved = true;
    });
    this.resize();
  }

  resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.w = w;
    this.h = h;
    this.dpr = Math.min(window.devicePixelRatio, 1.75);
    this.renderer.setPixelRatio(this.dpr);
    this.renderer.setSize(w, h, false);
    Object.assign(this.camera, { left: -w / 2, right: w / 2, top: h / 2, bottom: -h / 2 });
    this.camera.updateProjectionMatrix();
    const opts = { type: THREE.HalfFloatType, depthBuffer: false };
    this.sceneRT?.dispose();
    this.sceneRT = new THREE.WebGLRenderTarget(w * this.dpr, h * this.dpr, { depthBuffer: true });
    const tw = Math.ceil(w / 6);
    const th = Math.ceil(h / 6);
    this.trailA?.dispose();
    this.trailB?.dispose();
    this.trailA = new THREE.WebGLRenderTarget(tw, th, opts);
    this.trailB = new THREE.WebGLRenderTarget(tw, th, opts);
    this.trailMat.uniforms.uAspect.value = w / h;
    this.postMat.uniforms.uRes.value.set(w, h);
  }

  // Mirror a 2D canvas as a plane that follows `el` around the page.
  add(el, source, { seed = Math.random() * 100, hover = 0, frame = null } = {}) {
    const tex = new THREE.CanvasTexture(source);
    tex.generateMipmaps = false;
    tex.minFilter = THREE.LinearFilter;
    const mat = new THREE.ShaderMaterial({
      vertexShader: planeVert,
      fragmentShader: planeFrag,
      uniforms: {
        uTex: { value: tex },
        uVel: { value: 0 },
        uTime: { value: 0 },
        uRes: { value: new THREE.Vector2(1, 1) },
        uBreak: { value: 0 },
        uTear: { value: 0 },
        uSeed: { value: seed },
        uMouse: { value: new THREE.Vector2(-9, -9) },
        uHover: { value: 0 },
      },
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 24, 16), mat);
    this.scene.add(mesh);
    const plane = { el, source, tex, mesh, uniforms: mat.uniforms, hoverAmt: hover, breakAmt: 0, tearAmt: 0, frame, sw: source.width, sh: source.height };
    this.planes.push(plane);
    return plane;
  }

  // A scanner plane: an image (a URL or a canvas) treated panel by panel on the GPU.
  addScan(el, src, { rects, dark, light, flat, seed = 1 }) {
    const tex = typeof src === 'string' ? new THREE.TextureLoader().load(src, (t) => uniforms.uImg.value.set(t.image.width, t.image.height)) : new THREE.CanvasTexture(src);
    tex.generateMipmaps = false;
    tex.minFilter = THREE.LinearFilter;
    const R = Array.from({ length: 10 }, (_, i) => (rects[i] ? new THREE.Vector4(...rects[i].r) : new THREE.Vector4(0, 0, 0, 0)));
    const uniforms = {
      uTex: { value: tex },
      uRes: { value: new THREE.Vector2(1, 1) },
      uImg: { value: new THREE.Vector2(typeof src === 'string' ? 16 : src.width, typeof src === 'string' ? 9 : src.height) },
      uProg: { value: 0 },
      uTime: { value: 0 },
      uShuffle: { value: 0 },
      uVel: { value: 0 },
      uDark: { value: new THREE.Color(dark) },
      uLight: { value: new THREE.Color(light) },
      uFlat: { value: new THREE.Color(flat) },
      uR: { value: R },
      uK: { value: Array.from({ length: 10 }, (_, i) => rects[i]?.k ?? 0) },
      uRev: { value: Array.from({ length: 10 }, (_, i) => rects[i]?.rev ?? 0) },
      uBreak: { value: 0 },
      uTear: { value: 0 },
      uMouse: { value: new THREE.Vector2(-9, -9) },
      uHover: { value: 0 },
      uSeed: { value: seed },
    };
    const mat = new THREE.ShaderMaterial({ vertexShader: planeVert, fragmentShader: scanFrag, uniforms });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 24, 16), mat);
    this.scene.add(mesh);
    const plane = { el, source: null, tex, mesh, uniforms, hoverAmt: 0.6, breakAmt: 0, tearAmt: 0, frame: null, scan: true, prog: 0, shuffle: 0 };
    this.planes.push(plane);
    return plane;
  }

  render(dt, velocity) {
    this.time += dt;
    // Scroll speed, normalised and smoothed, drives the tearing and bending.
    const target = this.reduced ? 0 : Math.max(-1, Math.min(1, velocity / 45));
    this.vel += (target - this.vel) * (1 - Math.exp(-dt * 8));

    for (const p of this.planes) {
      const r = p.el.getBoundingClientRect();
      const on = r.bottom > -100 && r.top < this.h + 100 && r.width > 0;
      p.mesh.visible = on;
      if (!on) continue;
      p.mesh.position.set(r.left + r.width / 2 - this.w / 2, this.h / 2 - (r.top + r.height / 2), 0);
      p.mesh.scale.set(r.width, r.height, 1);
      if (p.scan) {
        p.uniforms.uProg.value = p.prog;
        p.uniforms.uShuffle.value = p.shuffle;
      } else if (p.source.width !== p.sw || p.source.height !== p.sh) {
        // A canvas that changed size needs a fresh texture; otherwise upload only what redrew.
        p.tex.dispose();
        p.tex = new THREE.CanvasTexture(p.source);
        p.tex.generateMipmaps = false;
        p.tex.minFilter = THREE.LinearFilter;
        p.uniforms.uTex.value = p.tex;
        p.sw = p.source.width;
        p.sh = p.source.height;
      } else if (!p.frame || p.frame.drawn) {
        p.tex.needsUpdate = true;
      }
      if (p.frame) p.frame.drawn = false;
      const u = p.uniforms;
      u.uVel.value = this.vel;
      u.uTime.value = this.time;
      u.uRes.value.set(r.width, r.height);
      u.uBreak.value = p.breakAmt;
      u.uTear.value = p.tearAmt;
      const mx = (this.mouse.x * this.w - r.left) / r.width;
      const my = (this.mouse.y * this.h - (this.h - r.bottom)) / r.height;
      const inside = mx > 0 && mx < 1 && my > 0 && my < 1;
      u.uMouse.value.set(mx, my);
      u.uHover.value += ((inside && !this.reduced ? p.hoverAmt : 0) - u.uHover.value) * (1 - Math.exp(-dt * 6));
    }

    // Cursor trail: decay last frame's trail and splat the new movement into it.
    const m = this.mouse;
    const move = this.reduced ? [0, 0] : [m.x - m.px, m.y - m.py];
    m.px = m.x;
    m.py = m.y;
    this.trailMat.uniforms.tPrev.value = this.trailA.texture;
    this.trailMat.uniforms.uMouse.value.set(m.x, m.y);
    this.trailMat.uniforms.uMove.value.set(move[0] * 6, move[1] * 6);
    this.trailMat.uniforms.uDecay.value = Math.pow(0.94, dt * 60);
    this.renderer.setRenderTarget(this.trailB);
    this.renderer.render(this.trailScene, this.quadCam);
    [this.trailA, this.trailB] = [this.trailB, this.trailA];

    this.renderer.setRenderTarget(this.sceneRT);
    this.renderer.clear();
    this.renderer.render(this.scene, this.camera);

    this.renderer.setRenderTarget(null);
    this.renderer.clear();
    this.postMat.uniforms.tScene.value = this.sceneRT.texture;
    this.postMat.uniforms.tTrail.value = this.trailA.texture;
    this.postMat.uniforms.uTime.value = this.time;
    this.postMat.uniforms.uVel.value = this.vel;
    this.renderer.render(this.postScene, this.quadCam);
  }
}
