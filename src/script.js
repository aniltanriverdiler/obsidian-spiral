import * as THREE from 'three';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { vertexShader, fragmentShader } from './shaders.js';
import { initGallery } from './gallery.js';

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
  reducedBaseRotationSpeed: 0,
  scrollRotationMultiplier: 0.0035,
  reducedScrollRotationMultiplier: 0.00065,
  rotationDecay: 0.9,
  scrollMultiplier: 1.25,
  cameraYMultiplier: 0.2,
  reducedCameraYMultiplier: 0.05,
  parallaxStrength: 0.1,
  spiralOffsetY: -2.0,
  motionEpsilon: 0.0006,
};

const hero = document.querySelector('.hero');

if (!hero) {
  throw new Error('The .hero WebGL container is missing.');
}

gsap.registerPlugin(ScrollTrigger);

const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
const coarsePointerQuery = window.matchMedia('(pointer: coarse)');
const initialIsMobile = isMobileViewport();
const initialIsLowPower = isLowPowerDevice();

const state = {
  isMobile: initialIsMobile,
  isLowPower: initialIsLowPower,
  width: Math.max(hero.clientWidth, 1),
  height: Math.max(hero.clientHeight, 1),
  reducedMotion: reducedMotionQuery.matches,
  isDocumentVisible: !document.hidden,
  isHeroActive: true,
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
  frameInterval: getFrameInterval(initialIsLowPower),
};

let scene;
let camera;
let renderer;
let spiral;
let webglRafId = 0;
let lenisRafId = 0;
let resizeRafId = 0;
let resizeRefreshTimer = 0;
let lastWebGLTime = 0;
let galleryCleanup = () => {};
let heroObserver;
let cancelWebGLSetup = () => {};
let disposed = false;

const webglResources = {
  textures: new Set(),
  geometries: new Set(),
  materials: new Set(),
};

const lenis = new Lenis({
  duration: state.reducedMotion ? 0.55 : 1.2,
  smoothWheel: !state.reducedMotion,
  smoothTouch: false,
  easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
});

lenis.on('scroll', ({ scroll, limit, velocity }) => {
  const safeLimit = Math.max(limit, 1);
  const scrollVelocity = Number.isFinite(velocity) ? velocity : 0;
  const rotationMultiplier = state.reducedMotion
    ? CONFIG.reducedScrollRotationMultiplier
    : CONFIG.scrollRotationMultiplier;

  state.scrollProgress = Math.min(scroll / safeLimit, 1);
  state.scrollVelocity = Math.abs(scrollVelocity);
  state.spinVelocity += scrollVelocity * rotationMultiplier * CONFIG.scrollMultiplier;
  state.spinVelocity = THREE.MathUtils.clamp(state.spinVelocity, -0.08, 0.08);

  requestWebGLFrame();
  ScrollTrigger.update();
});

galleryCleanup = initGallery({
  onOpen: () => lenis.stop(),
  onClose: () => lenis.start(),
});

const ctx = gsap.context(() => {
  const revealDistance = state.reducedMotion ? 8 : 28;
  const revealDuration = state.reducedMotion ? 0.35 : 0.95;

  gsap.utils.toArray('.reveal-text').forEach((el) => {
    gsap.fromTo(
      el,
      { opacity: 0, y: revealDistance },
      {
        opacity: 1,
        y: 0,
        duration: revealDuration,
        ease: 'power3.out',
        onStart: () => {
          el.style.willChange = 'opacity, transform';
        },
        onComplete: () => {
          el.style.willChange = '';
        },
        scrollTrigger: {
          trigger: el,
          start: 'top 82%',
          toggleActions: 'play none none none',
          once: true,
        },
      },
    );
  });

  const galleryCards = gsap.utils.toArray('.gallery-reveal');

  if (galleryCards.length) {
    gsap.set(galleryCards, { opacity: 0, y: state.reducedMotion ? 6 : 24 });

    ScrollTrigger.batch(galleryCards, {
      start: 'top 84%',
      once: true,
      onEnter: (batch) => {
        gsap.to(batch, {
          opacity: 1,
          y: 0,
          duration: state.reducedMotion ? 0.35 : 0.8,
          ease: 'power3.out',
          stagger: state.reducedMotion ? 0.015 : 0.045,
          onStart: () => {
            batch.forEach((el) => {
              el.style.willChange = 'opacity, transform';
            });
          },
          onComplete: () => {
            batch.forEach((el) => {
              el.style.willChange = '';
            });
          },
        });
      },
    });
  }
});

setupHeroObserver();
startLenisLoop();
cancelWebGLSetup = scheduleWebGLSetup(initWebGL);

window.addEventListener('load', handleWindowLoad, { once: true });
window.addEventListener('mousemove', handleMouseMove, { passive: true });
window.addEventListener('resize', requestResize, { passive: true });
document.addEventListener('visibilitychange', handleVisibilityChange);
addMediaListener(reducedMotionQuery, handleReducedMotionChange);
addMediaListener(coarsePointerQuery, handleDeviceProfileChange);

if (import.meta.hot) {
  import.meta.hot.dispose(cleanup);
}

function isMobileViewport() {
  return window.innerWidth < 768 || coarsePointerQuery.matches;
}

function isLowPowerDevice() {
  const memory = navigator.deviceMemory ?? 8;
  const cores = navigator.hardwareConcurrency ?? 8;

  return isMobileViewport() || memory <= 4 || cores <= 4;
}

function getFrameInterval(isLowPower = state.isLowPower) {
  return isLowPower ? 1000 / 45 : 1000 / 60;
}

function getPixelRatio() {
  const maxRatio = state.isMobile || state.isLowPower ? 1.5 : 2;

  return Math.min(window.devicePixelRatio || 1, maxRatio);
}

function getMaxTextureAnisotropy() {
  const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();

  return state.isMobile ? Math.min(maxAnisotropy, 4) : maxAnisotropy;
}

function addMediaListener(query, callback) {
  if ('addEventListener' in query) {
    query.addEventListener('change', callback);
    return;
  }

  query.addListener(callback);
}

function removeMediaListener(query, callback) {
  if ('removeEventListener' in query) {
    query.removeEventListener('change', callback);
    return;
  }

  query.removeListener(callback);
}

function startLenisLoop() {
  if (lenisRafId || disposed || !state.isDocumentVisible) return;

  lenisRafId = requestAnimationFrame(lenisTick);
}

function stopLenisLoop() {
  if (!lenisRafId) return;

  cancelAnimationFrame(lenisRafId);
  lenisRafId = 0;
}

function lenisTick(time) {
  if (disposed || !state.isDocumentVisible) {
    lenisRafId = 0;
    return;
  }

  lenis.raf(time);
  lenisRafId = requestAnimationFrame(lenisTick);
}

function setupHeroObserver() {
  if (!('IntersectionObserver' in window)) return;

  heroObserver = new IntersectionObserver(
    ([entry]) => {
      state.isHeroActive = entry.isIntersecting;

      if (state.isHeroActive) {
        requestWebGLFrame();
      } else {
        stopWebGLLoop();
      }
    },
    {
      rootMargin: state.isMobile ? '80px 0px' : '160px 0px',
      threshold: 0.01,
    },
  );

  heroObserver.observe(hero);
}

function scheduleWebGLSetup(callback) {
  if ('requestIdleCallback' in window) {
    const idleId = window.requestIdleCallback(callback, { timeout: 1500 });
    return () => window.cancelIdleCallback(idleId);
  }

  let nestedRafId = 0;
  const rafId = requestAnimationFrame(() => {
    nestedRafId = requestAnimationFrame(callback);
  });

  return () => {
    cancelAnimationFrame(rafId);
    cancelAnimationFrame(nestedRafId);
  };
}

async function initWebGL() {
  if (disposed || renderer) return;

  updateStateSize();

  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(45, state.width / state.height, 0.1, 100);
  renderer = new THREE.WebGLRenderer({
    antialias: !(state.isMobile || state.isLowPower),
    alpha: true,
    powerPreference: 'high-performance',
  });

  renderer.setPixelRatio(getPixelRatio());
  renderer.setClearColor(0x000000, 0);
  renderer.setSize(state.width, state.height, false);
  renderer.domElement.classList.add('hero__canvas');
  hero.appendChild(renderer.domElement);

  camera.position.set(0, 0, CONFIG.cameraZ + (state.isMobile ? 3 : 0));
  camera.lookAt(0, 0, 0);

  resize();

  const textures = await loadTextures();

  if (disposed || !renderer) {
    textures.forEach((texture) => texture.dispose());
    return;
  }

  spiral = buildSpiral(textures);
  scene.add(spiral);

  hero.classList.add('is-webgl-ready');
  requestWebGLFrame();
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
  webglResources.geometries.add(geometry);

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
  const materials = textures.map((texture) => {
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

    webglResources.materials.add(material);
    return material;
  });

  for (let i = 0; i < totalTiles; i += 1) {
    const progress = i / Math.max(totalTiles - 1, 1);
    const radius = THREE.MathUtils.lerp(CONFIG.startRadius, CONFIG.endRadius, progress);
    const geometry = createCurvedTileGeometry(radius, arcAngle, tileHeight, CONFIG.tileSegments);
    const material = materials[i % materials.length];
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
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.anisotropy = getMaxTextureAnisotropy();
  texture.needsUpdate = true;
  webglResources.textures.add(texture);
}

function requestWebGLFrame() {
  if (webglRafId || disposed || !canRenderWebGL()) return;

  webglRafId = requestAnimationFrame(tick);
}

function stopWebGLLoop() {
  if (!webglRafId) return;

  cancelAnimationFrame(webglRafId);
  webglRafId = 0;
  lastWebGLTime = 0;
}

function canRenderWebGL() {
  return renderer && scene && camera && spiral && state.isDocumentVisible && state.isHeroActive;
}

function shouldContinueRendering(hasMotion) {
  if (!canRenderWebGL()) return false;
  if (state.reducedMotion) return hasMotion;

  return state.isHeroActive || hasMotion;
}

function tick(time) {
  webglRafId = 0;

  if (!canRenderWebGL()) return;

  if (lastWebGLTime && time - lastWebGLTime < state.frameInterval) {
    webglRafId = requestAnimationFrame(tick);
    return;
  }

  const delta = lastWebGLTime ? Math.min(time - lastWebGLTime, 64) : 1000 / 60;
  const frameScale = delta / (1000 / 60);
  const smoothing = 1 - Math.pow(1 - CONFIG.cameraSmoothing, frameScale);
  let hasMotion = false;
  let cameraMoved = false;

  lastWebGLTime = time;

  const baseRotation = state.reducedMotion ? CONFIG.reducedBaseRotationSpeed : CONFIG.baseRotationSpeed;

  if (baseRotation !== 0) {
    spiral.rotation.y += baseRotation * frameScale;
    hasMotion = true;
  }

  if (Math.abs(state.spinVelocity) > CONFIG.motionEpsilon) {
    spiral.rotation.y += state.spinVelocity * frameScale;
    state.spinVelocity *= Math.pow(CONFIG.rotationDecay, frameScale);
    hasMotion = true;
  } else {
    state.spinVelocity = 0;
  }

  if (state.reducedMotion || state.isMobile) {
    state.targetTiltX = 0;
    state.targetTiltZ = 0;
  }

  const nextTiltX = state.currentTiltX + (state.targetTiltX - state.currentTiltX) * smoothing;
  const nextTiltZ = state.currentTiltZ + (state.targetTiltZ - state.currentTiltZ) * smoothing;

  if (
    Math.abs(nextTiltX - state.currentTiltX) > CONFIG.motionEpsilon ||
    Math.abs(nextTiltZ - state.currentTiltZ) > CONFIG.motionEpsilon
  ) {
    state.currentTiltX = nextTiltX;
    state.currentTiltZ = nextTiltZ;
    spiral.rotation.x = state.currentTiltX;
    spiral.rotation.z = state.currentTiltZ;
    hasMotion = true;
  }

  const cameraYMultiplier = state.reducedMotion ? CONFIG.reducedCameraYMultiplier : CONFIG.cameraYMultiplier;
  state.targetCameraY = -state.scrollProgress * cameraYMultiplier * 10;
  const nextCameraY = state.currentCameraY + (state.targetCameraY - state.currentCameraY) * smoothing;

  if (Math.abs(nextCameraY - state.currentCameraY) > CONFIG.motionEpsilon) {
    state.currentCameraY = nextCameraY;
    camera.position.y = state.currentCameraY;
    cameraMoved = true;
    hasMotion = true;
  }

  if (cameraMoved) {
    camera.lookAt(0, state.currentCameraY * 0.4, 0);
  }

  renderer.render(scene, camera);

  if (shouldContinueRendering(hasMotion)) {
    webglRafId = requestAnimationFrame(tick);
  }
}

function updateStateSize() {
  state.isMobile = isMobileViewport();
  state.isLowPower = isLowPowerDevice();
  state.width = Math.max(hero.clientWidth, 1);
  state.height = Math.max(hero.clientHeight, 1);
  state.frameInterval = getFrameInterval();
}

function requestResize() {
  if (!resizeRafId) {
    resizeRafId = requestAnimationFrame(resize);
  }

  window.clearTimeout(resizeRefreshTimer);
  resizeRefreshTimer = window.setTimeout(() => {
    ScrollTrigger.refresh();
  }, 180);
}

function resize() {
  resizeRafId = 0;

  if (!renderer || !camera) return;

  updateStateSize();
  camera.aspect = state.width / state.height;
  camera.updateProjectionMatrix();
  camera.position.z = CONFIG.cameraZ + (state.isMobile ? 3 : 0);
  renderer.setPixelRatio(getPixelRatio());
  renderer.setSize(state.width, state.height, false);

  if (state.isMobile || state.reducedMotion) {
    state.targetTiltX = 0;
    state.targetTiltZ = 0;
  }

  requestWebGLFrame();
}

function handleWindowLoad() {
  ScrollTrigger.refresh();
  requestWebGLFrame();
}

function handleMouseMove(e) {
  if (state.isMobile || state.reducedMotion) return;

  state.mouseX = (e.clientX / window.innerWidth) * 2 - 1;
  state.mouseY = (e.clientY / window.innerHeight) * 2 - 1;
  state.targetTiltX = state.mouseY * CONFIG.parallaxStrength;
  state.targetTiltZ = state.mouseX * CONFIG.parallaxStrength * -0.5;

  requestWebGLFrame();
}

function handleVisibilityChange() {
  state.isDocumentVisible = !document.hidden;

  if (state.isDocumentVisible) {
    startLenisLoop();
    requestWebGLFrame();
  } else {
    stopLenisLoop();
    stopWebGLLoop();
  }
}

function handleReducedMotionChange(event) {
  state.reducedMotion = event.matches;
  state.targetTiltX = 0;
  state.targetTiltZ = 0;
  state.spinVelocity = 0;
  requestResize();
  requestWebGLFrame();
}

function handleDeviceProfileChange() {
  requestResize();
}

function cleanup() {
  disposed = true;
  cancelWebGLSetup();
  ctx.revert();
  ScrollTrigger.getAll().forEach((trigger) => trigger.kill());
  galleryCleanup();
  lenis.destroy();
  stopLenisLoop();
  stopWebGLLoop();

  if (resizeRafId) {
    cancelAnimationFrame(resizeRafId);
  }

  window.clearTimeout(resizeRefreshTimer);
  window.removeEventListener('load', handleWindowLoad);
  window.removeEventListener('mousemove', handleMouseMove);
  window.removeEventListener('resize', requestResize);
  document.removeEventListener('visibilitychange', handleVisibilityChange);
  removeMediaListener(reducedMotionQuery, handleReducedMotionChange);
  removeMediaListener(coarsePointerQuery, handleDeviceProfileChange);
  heroObserver?.disconnect();
  disposeWebGL();
}

function disposeWebGL() {
  webglResources.geometries.forEach((geometry) => geometry.dispose());
  webglResources.materials.forEach((material) => material.dispose());
  webglResources.textures.forEach((texture) => texture.dispose());
  webglResources.geometries.clear();
  webglResources.materials.clear();
  webglResources.textures.clear();

  if (renderer) {
    renderer.dispose();
    renderer.domElement.remove();
  }

  hero.classList.remove('is-webgl-ready');
  scene = null;
  camera = null;
  renderer = null;
  spiral = null;
}
