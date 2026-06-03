# Obsidian Spiral

A production-quality Vite 5 landing page for **Orison Field**, an original dark editorial creative studio concept. The page centres on a full-screen Three.js spiral image gallery built with curved shader-driven tiles, then moves into chaptered studio sections animated with Lenis, GSAP, and ScrollTrigger.

## Features

- Vanilla Vite 5 project: no React, no Next, no TypeScript.
- Full-screen sticky WebGL hero with a transparent Three.js canvas.
- 75 curved BufferGeometry image tiles arranged into a tapered spiral.
- Custom GLSL vertex and fragment shaders with edge vignette, depth fade, and subtle far-tile desaturation.
- Lenis smooth scrolling as the single scroll source.
- Scroll velocity drives temporary spiral spin acceleration.
- Scroll progress lifts the camera through the scene.
- Desktop mouse movement applies gentle parallax tilt to the spiral group.
- GSAP ScrollTrigger reveals run once on text below the hero only.
- Plain CSS editorial layout, responsive sections, grain overlay, and restrained hover states.

## Install

```bash
npm install
npm run dev
```

For production verification:

```bash
npm run build
```

## Project Structure

```text
project-root/
├── index.html
├── package.json
├── vite.config.js
├── .gitignore
├── README.md
├── public/
│   └── images/
│       └── img1.jpg ... img10.jpg
└── src/
    ├── script.js
    ├── shaders.js
    └── styles.css
```

## CONFIG

`src/script.js` starts with the requested `CONFIG` object. It controls the count, density, shape, camera, and interaction feel of the spiral.

| Key | Purpose |
| --- | --- |
| `totalImages` | Number of gallery textures loaded from `/public/images`. |
| `tilesPerRevolution` | Tile count around each full 360-degree turn. |
| `revolutions` | Number of vertical spiral turns. |
| `startRadius`, `endRadius` | Radius taper from top to bottom. |
| `tileHeightRatio` | Height of each image tile relative to the arc chord. |
| `tileSegments` | Curved geometry subdivisions per tile. |
| `spiralGap` | Vertical spacing between tiles. |
| `tileOverlap` | Tiny arc extension to hide gaps between adjacent tiles. |
| `cameraZ` | Base camera distance from the spiral. |
| `cameraSmoothing` | Interpolation amount for camera and tilt motion. |
| `baseRotationSpeed` | Constant idle rotation. |
| `scrollRotationMultiplier` | How much Lenis velocity contributes to spin. |
| `rotationDecay` | How quickly scroll-driven spin settles. |
| `scrollMultiplier` | Extra scale for scroll velocity input. |
| `cameraYMultiplier` | How far scroll progress moves the camera vertically. |
| `parallaxStrength` | Mouse tilt strength on desktop. |
| `spiralOffsetY` | Overall vertical offset of the spiral group. |

## How It Works

### Geometry

Each tile is a custom `BufferGeometry`, not a plane. `createCurvedTileGeometry()` walks along an arc, creates top and bottom vertices at each slice, assigns UVs from left to right, stitches the slices with indexed triangles, and computes normals. The spiral then rotates and stacks those curved tiles around the Y axis.

### Scroll To Camera

Lenis emits scroll progress from `scroll / limit`. The render loop converts that value into `targetCameraY`, smooths it into `currentCameraY`, assigns it to `camera.position.y`, and keeps the camera looking slightly into the same vertical movement.

### Velocity To Spin

Lenis velocity is added into `state.spinVelocity` on every scroll event. The render loop adds that velocity to `spiral.rotation.y`, then multiplies it by `rotationDecay` so the burst of movement eases away.

### Mouse Parallax

On desktop, mouse coordinates are normalized from -1 to 1. Those values become target X and Z tilt angles. The render loop eases the current tilt toward those targets and applies the result to the spiral group.

### Image Replacement

Replace the hero images in `public/images/` with files named `img1.jpg` through `img10.jpg`. Keep the same names and the app will load them automatically. Failed image loads fall back to a dark 1x1 `DataTexture`, so the spiral still renders.

### Tuning Looks

- More density: raise `tilesPerRevolution` or `revolutions`.
- Wider shape: raise `startRadius` and `endRadius`.
- More cone taper: increase the difference between `startRadius` and `endRadius`.
- Taller stack: raise `spiralGap`.
- Smoother tile curvature: raise `tileSegments`.
- More reactive scrolling: raise `scrollRotationMultiplier` or `scrollMultiplier`.
- Slower settling: raise `rotationDecay`.
- Stronger mouse feel: raise `parallaxStrength`.
- More camera travel: raise `cameraYMultiplier`.
