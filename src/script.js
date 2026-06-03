const CONFIG = {
  totalImages: 10,
  tilesPerRevolution: 15,
  revolutions: 5,
  startRadius: 5,
  endRadius: 3.5,
  tileHeightRatio: 1.1,
  tileSegments: 24,
  spiralGap: 0.35,
  tileOverlap: 0.005,
  cameraZ: 12,
  cameraSmoothing: 0.075,
  baseRotationSpeed: 0.001,
  scrollRotationMultiplier: 0.0035,
  rotationDecay: 0.9,
  scrollMultiplier: 1.25,
  cameraYMultiplier: 0.2,
  parallaxStrength: 0.1,
  spiralOffsetY: -2.0,
};

import * as THREE from 'three';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { vertexShader, fragmentShader } from './shaders.js';
import { initGallery } from './gallery.js';

const hero = document.querySelector('.hero');

if (!hero) {
  throw new Error('The .hero WebGL container is missing.');
}

const state = {
  isMobile: window.innerWidth < 768,
  width: hero.clientWidth,
  height: hero.clientHeight,
  scrollProgress: 0,
  scrollVelocity: 0,
  spinVelocity: 0,
  targetCameraY: 0,
  currentCameraY: 0,
  mouseX: 0,
  mouseY: 0,
  targetTiltX: 0,
  targetTiltZ: 0,
  currentTiltX: 0,
  currentTiltZ: 0,
};

let scene;
let camera;
let renderer;
let spiral;
let rafId = 0;
let galleryCleanup = () => {};
const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

gsap.registerPlugin(ScrollTrigger);

const lenis = new Lenis({
  duration: 1.2,
  smoothWheel: true,
  smoothTouch: false,
  easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
});

lenis.on('scroll', ({ scroll, limit, velocity }) => {
  state.scrollProgress = Math.min(scroll / Math.max(limit, 1), 1);
  state.scrollVelocity = velocity;
  state.spinVelocity += velocity * CONFIG.scrollRotationMultiplier * CONFIG.scrollMultiplier;
  ScrollTrigger.update();
});

function lenisRaf(time) {
  lenis.raf(time);
  requestAnimationFrame(lenisRaf);
}

requestAnimationFrame(lenisRaf);

galleryCleanup = initGallery({
  onOpen: () => lenis.stop(),
  onClose: () => lenis.start(),
});

const ctx = gsap.context(() => {
  gsap.utils.toArray('.reveal-text').forEach((el) => {
    gsap.fromTo(
      el,
      { opacity: 0, y: prefersReducedMotion.matches ? 10 : 50 },
      {
        opacity: 1,
        y: 0,
        duration: prefersReducedMotion.matches ? 0.45 : 1.4,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: el,
          start: 'top 80%',
          toggleActions: 'play none none none',
          once: true,
        },
      },
    );
  });

  const galleryCards = gsap.utils.toArray('.gallery-reveal');

  if (galleryCards.length) {
    gsap.fromTo(
      galleryCards,
      { opacity: 0, y: prefersReducedMotion.matches ? 8 : 32 },
      {
        opacity: 1,
        y: 0,
        duration: prefersReducedMotion.matches ? 0.45 : 1.25,
        ease: 'power3.out',
        stagger: prefersReducedMotion.matches ? 0.02 : 0.08,
        scrollTrigger: {
          trigger: '.gallery__grid',
          start: 'top 78%',
          toggleActions: 'play none none none',
          once: true,
        },
      },
    );
  }
});

if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    ctx.revert();
    galleryCleanup();
    lenis.destroy();
    cancelAnimationFrame(rafId);
    disposeWebGL();
  });
}

window.addEventListener('load', () => ScrollTrigger.refresh());

window.addEventListener('mousemove', (e) => {
  if (state.isMobile) return;
  state.mouseX = (e.clientX / window.innerWidth) * 2 - 1;
  state.mouseY = (e.clientY / window.innerHeight) * 2 - 1;
  state.targetTiltX = state.mouseY * CONFIG.parallaxStrength;
  state.targetTiltZ = state.mouseX * CONFIG.parallaxStrength * -0.5;
});

function scheduleWebGLSetup(callback) {
  if ('requestIdleCallback' in window) {
    window.requestIdleCallback(callback, { timeout: 1500 });
    return;
  }

  requestAnimationFrame(() => requestAnimationFrame(callback));
}

scheduleWebGLSetup(initWebGL);

async function initWebGL() {
  updateStateSize();

  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(45, state.width / state.height, 0.1, 100);
  renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance',
  });

  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setClearColor(0x000000, 0);
  renderer.setSize(state.width, state.height, false);
  renderer.domElement.classList.add('hero__canvas');
  hero.appendChild(renderer.domElement);

  camera.position.set(0, 0, CONFIG.cameraZ + (state.isMobile ? 3 : 0));

  window.addEventListener('resize', resize);
  resize();

  const textures = await loadTextures();
  spiral = buildSpiral(textures);
  scene.add(spiral);

  hero.classList.add('is-webgl-ready');
  tick();
}

function createCurvedTileGeometry(radius, arcAngle, tileHeight, segments) {
  const geometry = new THREE.BufferGeometry();
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let i = 0; i <= segments; i += 1) {
    const t = i / segments;
    const theta = (t - 0.5) * arcAngle;
    const x = Math.sin(theta) * radius;
    const z = Math.cos(theta) * radius;

    positions.push(x, tileHeight / 2, z);
    positions.push(x, -tileHeight / 2, z);
    uvs.push(t, 1);
    uvs.push(t, 0);
  }

  for (let i = 0; i < segments; i += 1) {
    const a = i * 2;
    const b = a + 1;
    const c = a + 2;
    const d = a + 3;

    indices.push(a, b, c);
    indices.push(b, d, c);
  }

  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();

  return geometry;
}

function buildSpiral(textures) {
  const group = new THREE.Group();
  const totalTiles = CONFIG.tilesPerRevolution * CONFIG.revolutions;
  const angleStep = (Math.PI * 2) / CONFIG.tilesPerRevolution;
  const arcAngle = angleStep + CONFIG.tileOverlap;
  const chord = 2 * CONFIG.startRadius * Math.sin(angleStep / 2);
  const tileHeight = chord * CONFIG.tileHeightRatio;
  const startY = ((totalTiles - 1) * CONFIG.spiralGap) / 2;

  for (let i = 0; i < totalTiles; i += 1) {
    const progress = i / Math.max(totalTiles - 1, 1);
    const radius = THREE.MathUtils.lerp(CONFIG.startRadius, CONFIG.endRadius, progress);
    const geometry = createCurvedTileGeometry(radius, arcAngle, tileHeight, CONFIG.tileSegments);
    const texture = textures[i % textures.length];
    const material = new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms: {
        uMap: { value: texture },
        uCameraPosition: { value: camera.position },
      },
      side: THREE.DoubleSide,
      transparent: true,
    });
    const tile = new THREE.Mesh(geometry, material);

    tile.position.y = startY - i * CONFIG.spiralGap;
    tile.rotation.y = i * angleStep;
    group.add(tile);
  }

  group.position.y = CONFIG.spiralOffsetY;
  return group;
}

function loadTextures() {
  const loader = new THREE.TextureLoader();
  const sources = Array.from({ length: CONFIG.totalImages }, (_, i) => `/images/img${i + 1}.jpg`);

  return Promise.all(sources.map((source) => loadTexture(source, loader)));
}

function loadTexture(source, loader) {
  return new Promise((resolve) => {
    loader.load(
      source,
      (texture) => {
        prepareTexture(texture);
        resolve(texture);
      },
      undefined,
      () => {
        const texture = new THREE.DataTexture(new Uint8Array([22, 22, 24, 255]), 1, 1, THREE.RGBAFormat);
        texture.needsUpdate = true;
        prepareTexture(texture);
        resolve(texture);
      },
    );
  });
}

function prepareTexture(texture) {
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
}

function tick() {
  if (!renderer || !scene || !camera || !spiral) return;

  spiral.rotation.y += CONFIG.baseRotationSpeed + state.spinVelocity;
  state.spinVelocity *= CONFIG.rotationDecay;

  if (!state.isMobile) {
    state.currentTiltX += (state.targetTiltX - state.currentTiltX) * CONFIG.cameraSmoothing;
    state.currentTiltZ += (state.targetTiltZ - state.currentTiltZ) * CONFIG.cameraSmoothing;
    spiral.rotation.x = state.currentTiltX;
    spiral.rotation.z = state.currentTiltZ;
  }

  state.targetCameraY = -state.scrollProgress * CONFIG.cameraYMultiplier * 10;
  state.currentCameraY += (state.targetCameraY - state.currentCameraY) * CONFIG.cameraSmoothing;
  camera.position.y = state.currentCameraY;
  camera.lookAt(0, state.currentCameraY * 0.4, 0);

  renderer.render(scene, camera);
  rafId = requestAnimationFrame(tick);
}

function updateStateSize() {
  state.isMobile = window.innerWidth < 768;
  state.width = Math.max(hero.clientWidth, 1);
  state.height = Math.max(hero.clientHeight, 1);
}

function resize() {
  if (!renderer || !camera) return;

  updateStateSize();
  camera.aspect = state.width / state.height;
  camera.updateProjectionMatrix();
  camera.position.z = CONFIG.cameraZ + (state.isMobile ? 3 : 0);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(state.width, state.height, false);

  if (state.isMobile) {
    state.targetTiltX = 0;
    state.targetTiltZ = 0;
  }
}

function disposeWebGL() {
  if (!renderer) return;

  if (spiral) {
    spiral.traverse((child) => {
      if (!child.isMesh) return;
      child.geometry.dispose();
      child.material.dispose();
    });
  }

  renderer.dispose();
  renderer.domElement.remove();
}
