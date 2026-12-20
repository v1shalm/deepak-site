# Deepak Maurya, portfolio

Two versions of a portfolio for Deepak Maurya, product designer and builder in Mumbai.

- **v1:** https://deepak-site-silk.vercel.app. A glitch collage on white with WebGL scans of five case studies, a 3D career tower and a physics playground.
- **v2:** https://deepak-site-silk.vercel.app/v2/. One long scroll. His name splits around a row of project tiles, the tiles orbit and settle, then come the work, two arch wipes, crafts, outcomes and a contact form.

## Run it

```bash
npm install
npm run dev
```

Open http://localhost:5173 for v1 and http://localhost:5173/v2/ for v2.

## Build

```bash
npm run build
```

The output goes to `dist/`. Every push to `main` deploys to production on Vercel.

## Stack

Vite, GSAP with ScrollTrigger and SplitText, Lenis, Three.js and matter-js. No framework.

## Where things live

- `src/content.js`: every case study, role and line of copy.
- `index.html`, `src/main.js`, `src/style.css`: v1.
- `v2/index.html`, `src/v2.js`, `src/v2.css`: v2.
- `public/work/`: Deepak's project images. `public/v2/t/`: the v2 tiles cropped from them.
