## 🌀 Obsidian Spiral

**Obsidian Spiral** is a production-quality Vite 5 landing page for **Orison Field**, an original dark editorial creative studio concept set in Porto. The experience opens with a full-screen Three.js spiral image gallery built from curved shader-driven tiles, then unfolds into chaptered studio sections animated with Lenis, GSAP, and ScrollTrigger.

---

## 🖼 Preview

![Orison Field — Obsidian Spiral hero](./public/images/hero-desktop.png)

---

## 🚀 Live Demo & Source

- 🌐 **Live Demo:** [https://obsidian-spiral.vercel.app/](https://obsidian-spiral.vercel.app/)
- 💻 **GitHub Repository:** [`https://github.com/aniltanriverdiler/obsidian-spiral.git`](https://github.com/aniltanriverdiler/obsidian-spiral.git)

---

## ✨ Features

- **Vanilla Vite 5 stack**
  - No React, no Next.js, no TypeScript — plain HTML, CSS, and JavaScript modules
- **Full-screen WebGL hero**
  - Transparent Three.js canvas behind editorial typography and navigation
- **Spiral image gallery**
  - 75 curved `BufferGeometry` tiles arranged in a tapered spiral
  - Custom GLSL vertex and fragment shaders with edge vignette, depth fade, and subtle far-tile desaturation
- **Scroll-driven motion**
  - Lenis as the single smooth-scroll source
  - Scroll velocity temporarily accelerates spiral rotation; scroll progress lifts the camera through the scene
- **Desktop parallax**
  - Mouse movement applies gentle tilt to the spiral group on pointer-fine devices
- **Editorial content below the hero**
  - Manifesto, Practice, Field, and Conversation chapters with grain overlay and restrained hover states
  - GSAP ScrollTrigger reveals run once on text sections below the hero
- **Performance-aware behaviour**
  - Reduced-motion, coarse-pointer, mobile viewport, and low-power device paths tune rotation, camera travel, and frame pacing
- **Field gallery section**
  - Curated archive grid with variant layouts driven by `src/gallery.js`

---

## 🧱 Tech Stack

- **Vite 5** — development server and production build
- **Three.js** — WebGL scene, curved tile geometry, and custom shaders
- **Lenis** — smooth scrolling and scroll velocity
- **GSAP** + **ScrollTrigger** — section reveals below the hero
- **Plain CSS** — editorial layout, responsive sections, and typography (Instrument Serif, Manrope)

---

## 📂 Project Structure

```bash
obsidian-spiral/
├── index.html              # Page markup and studio copy
├── package.json
├── vite.config.js
├── .gitignore
├── README.md
├── public/
│   └── images/
│       ├── hero-desktop.png   # README / marketing preview
│       └── img1.jpg … img10.jpg   # Spiral + Field gallery textures
└── src/
    ├── script.js           # CONFIG, Three.js spiral, Lenis, scroll & parallax
    ├── shaders.js          # GLSL vertex and fragment shaders
    ├── gallery.js          # Field section items and layout variants
    └── styles.css          # Editorial layout and responsive rules
```

---

## 🛠️ Installation & Run

### Requirements

- Node.js **18+**
- `npm` (or `pnpm` / `yarn`)

### Steps

```bash
# 1. Clone the repository
git clone https://github.com/aniltanriverdiler/obsidian-spiral.git
cd obsidian-spiral

# 2. Install dependencies
npm install

# 3. Start the dev server
npm run dev

# 4. Open in your browser
# Default Vite address:
http://127.0.0.1:5173
```

### Production Build

```bash
# Vite production build
npm run build

# Preview the production build locally
npm run preview
```

---

## 📜 NPM Scripts

- **`npm run dev`** — Vite development server (`--host 127.0.0.1`)
- **`npm run build`** — Vite production build to `dist/`
- **`npm run preview`** — Preview the production build locally

---

## ⚙️ CONFIG

`src/script.js` starts with a `CONFIG` object that controls spiral density, shape, camera feel, and interaction strength.

| Key | Purpose |
| --- | --- |
| `totalImages` | Number of gallery textures loaded from `/public/images/` |
| `tilesPerRevolution` | Tile count around each full 360° turn |
| `revolutions` | Number of vertical spiral turns |
| `startRadius`, `endRadius` | Radius taper from top to bottom |
| `tileHeightRatio` | Height of each image tile relative to the arc chord |
| `tileSegments` | Curved geometry subdivisions per tile |
| `spiralGap` | Vertical spacing between tiles |
| `tileOverlap` | Tiny arc extension to hide gaps between adjacent tiles |
| `cameraZ` | Base camera distance from the spiral |
| `cameraSmoothing` | Interpolation amount for camera and tilt motion |
| `baseRotationSpeed` | Constant idle rotation |
| `scrollRotationMultiplier` | How much Lenis velocity contributes to spin |
| `rotationDecay` | How quickly scroll-driven spin settles |
| `scrollMultiplier` | Extra scale for scroll velocity input |
| `cameraYMultiplier` | How far scroll progress moves the camera vertically |
| `parallaxStrength` | Mouse tilt strength on desktop |
| `spiralOffsetY` | Overall vertical offset of the spiral group |

### Tuning the look

- **More density:** raise `tilesPerRevolution` or `revolutions`
- **Wider shape:** raise `startRadius` and `endRadius`
- **More cone taper:** increase the gap between `startRadius` and `endRadius`
- **Taller stack:** raise `spiralGap`
- **Smoother tile curvature:** raise `tileSegments`
- **More reactive scrolling:** raise `scrollRotationMultiplier` or `scrollMultiplier`
- **Slower spin settling:** raise `rotationDecay` (closer to `1`)
- **Stronger mouse feel:** raise `parallaxStrength`
- **More camera travel:** raise `cameraYMultiplier`

---

## 🔧 How It Works

### Curved tile geometry

Each tile is a custom `BufferGeometry`, not a flat plane. The builder walks along an arc, places top and bottom vertices per slice, maps UVs left to right, stitches indexed triangles, and computes normals. Tiles stack and rotate around the Y axis to form the spiral.

### Scroll → camera

Lenis exposes scroll progress from `scroll / limit`. The render loop maps that value to `targetCameraY`, smooths it into `currentCameraY`, updates `camera.position.y`, and keeps the camera looking slightly into the vertical movement.

### Velocity → spin

Lenis velocity feeds `state.spinVelocity` on each scroll event. Each frame adds that velocity to `spiral.rotation.y`, then multiplies by `rotationDecay` so the burst eases away.

### Mouse parallax

On desktop, normalized pointer coordinates become target X/Z tilt angles. The render loop eases current tilt toward those targets and applies the result to the spiral group.

### Replacing images

Replace textures in `public/images/` with files named `img1.jpg` through `img10.jpg`. Keep the same names and the app loads them automatically. Failed loads fall back to a dark 1×1 `DataTexture` so the spiral still renders.

---

## 🤝 Contributing

If you have ideas for improvements or spot a bug:

1. Fork the repository
2. Create a new branch (`feat/...` or `fix/...`)
3. Implement and test your changes
4. Use clear, descriptive commit messages
5. Open a Pull Request

---

## 📧 Contact

- GitHub: [`https://github.com/aniltanriverdiler`](https://github.com/aniltanriverdiler)
- Project repo: [`https://github.com/aniltanriverdiler/obsidian-spiral.git`](https://github.com/aniltanriverdiler/obsidian-spiral.git)
- Live demo: [https://obsidian-spiral.vercel.app/](https://obsidian-spiral.vercel.app/)

For feedback or suggestions, open an issue or pull request on GitHub.
