# Nocturne Bouquet — Interactive 3D Botanical Experience

A real-time interactive 3D flower bouquet built with **React**, **Vite**, **TypeScript**, **Three.js**, **React Three Fiber**, **Drei**, **GSAP**, and **post-processing bloom**.

Every bloom, petal, sepal, serrated leaf, curved stem, pleated wrapping paper layer, and satin ribbon bow is generated procedurally in Three.js — no static images, videos, or external model downloads.

## Features

- **Procedural 3D Flora**
  - **9 multi-whorl roses** arranged via Fibonacci phyllotaxis (31 curved velvet petals + sculpted calyx & sepals per rose) across crimson, coral blush, champagne cream, and deep plum palettes.
  - **8 cupped tulips** with two alternating whorls, internal pistil & stamens, and satin clearcoat sheen — including cobalt-sapphire (`#155EEF`) accent tulips.
  - **Instanced decorative sprays**: sapphire forget-me-nots, airy ivory baby's breath, chamomile daisies, and arching silver-dollar eucalyptus sprigs.
  - **Layered florist wrap**: pleated dark slate-indigo outer paper, asymmetrical origami back wings, translucent ivory inner tissue, exposed hand-tied stems, and a sculpted `#155EEF` satin bow with swallowtail ribbons.
- **Procedural Canvas Textures**
  - Shared radiating petal vein diffuse/bump/roughness maps, pinnate leaf veining, handmade cotton-fiber paper grain, micro-ribbed satin twill, and Gaussian particle glow sprites.
- **Cinematography & Interaction**
  - Starts in an empty dark void, then choreographs a staggered **GSAP reveal & blooming sequence** as lights, particles, paper collar, and individual petal whorls unfurl.
  - Three-speed floating particle systems (warm golden pollen motes, sapphire bioluminescent sparks, and slow background bokeh orbs).
  - Subtle wind breeze sway, gentle continuous rotation, damped mouse parallax tilt, and smooth GSAP camera preset transitions (`Overview`, `Crown`, `Roses`, `Ribbon`).
  - Full `OrbitControls` navigation (drag to orbit, scroll to zoom), selective `Bloom`, `Vignette`, and `ACES_FILMIC` tone mapping.

## Running Locally

```bash
npm install
npm run dev
```

Open the local URL printed by Vite (usually `http://localhost:5173`).

## Production Build

```bash
npm run build
npm run preview
```

## Project Structure

```
src/
├── App.tsx                       # Canvas setup, tone mapping, state orchestration
├── index.css                     # Glassmorphic dark HUD styles
├── types/bouquet.ts              # Camera presets and botanical palette types
├── components/
│   ├── Overlay.tsx               # Minimal camera, rotation, wind, and replay HUD
│   └── CanvasErrorBoundary.tsx   # Graceful WebGL error fallback
└── scene/
    ├── BouquetScene.tsx          # Master GSAP reveal timeline, OrbitControls, camera transitions
    ├── Bouquet.tsx               # Instanced sprays, hero roses/tulips, live breeze animation
    ├── BouquetWrap.tsx           # Pleated paper collar, wings, tissue, and #155EEF satin bow
    ├── bouquetLayout.ts          # Deterministic 360° flower, stem, and foliage layout
    ├── Backdrop.tsx              # Atmospheric radial dome shader & soft light shaft
    ├── Lighting.tsx              # Key/rim/fill cinematic lighting + procedural Environment
    ├── Particles.tsx             # Three-speed glowing pollen, spark, and bokeh layers
    ├── Effects.tsx               # EffectComposer (Bloom, Vignette, ACES Filmic)
    └── geometry/
        ├── textures.ts           # Procedural CanvasTexture generators
        ├── flowers.ts            # Parametric petal, calyx, stem, leaf, and floret builders
        ├── wrap.ts               # Pleated cone, origami wing, and ribbon strip builders
        └── materials.ts          # Physical velvet petal, satin tulip, and foliage materials
```
"# Hiii" 
