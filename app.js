import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';

const GLB_URL = "./assets/Badespeakbuddy-v1.glb";
const HERO_LOGO_URL = "./assets/badespeaklogo-v1.glb";

const TOUR_STEPS = [
  {
    badge: "Step 1 of 3",
    title: "Our History",
    body: "BADESPEAK used to be a TeamSpeak server where friends played CS:GO, Minecraft, and various other games. Since 2026, we decided to switch to Discord. Since then, we've brought many new people onto our server and are active every day."
  },
  {
    badge: "Step 2 of 3",
    title: "Inside This Website",
    body: "On this website, you'll find infos and fun facts about the founders of BADESPEAK, along with details about our server."
  },
  {
    badge: "Step 3 of 3",
    title: "Join the Community",
    body: "Feel free to join the Discord server — either through the Discord button on Buddy or any of the Discord buttons on the website. We'd love to welcome new people!"
  }
];

const buddyBubble = document.getElementById('buddy-bubble');
const buddyHideBubbleBtn = document.getElementById('buddy-hide-bubble-btn');
const buddyShowBubbleBtn = document.getElementById('buddy-show-bubble-btn');
const buddyMessageEl = document.getElementById('buddy-message');

const buddyDiscordBtn = document.getElementById('buddy-discord-btn');
const buddyDiscordCard = document.getElementById('buddy-discord-card');
const buddyTourBtn = document.getElementById('buddy-tour-btn');

const tourBackdrop = document.getElementById('tour-backdrop');
const tourCardWrapper = document.getElementById('tour-card-wrapper');
const tourBuddySlot = document.getElementById('tour-buddy-slot');
const tourStepBadge = document.getElementById('tour-step-badge');
const tourTitle = document.getElementById('tour-title');
const tourBody = document.getElementById('tour-body');
const tourDots = document.getElementById('tour-dots');
const tourPrevBtn = document.getElementById('tour-prev-btn');
const tourNextBtn = document.getElementById('tour-next-btn');
const tourCloseX = document.getElementById('tour-close-x');

const buddyCanvasCard = document.getElementById('buddy-canvas-card');
const buddyCanvasContainer = document.getElementById('buddy-canvas-container');
const buddyCanvasInner = document.getElementById('buddy-canvas-inner');
const buddyModelLabel = document.getElementById('buddy-model-label');

let isTourActive = false;
let tourIndex = 0;
let wavePulse = 0;
let tourPopTimer = null;
let tourBobTimer = null;

function renderTourStep() {
  const step = TOUR_STEPS[tourIndex] || TOUR_STEPS[0];
  tourStepBadge.textContent = step.badge || `Step ${tourIndex + 1} of ${TOUR_STEPS.length}`;
  tourTitle.textContent = step.title;
  tourBody.textContent = step.body;
  tourPrevBtn.disabled = tourIndex === 0;
  tourNextBtn.textContent = tourIndex === TOUR_STEPS.length - 1 ? 'Finish Tour' : 'Next';

  tourDots.innerHTML = '';
  TOUR_STEPS.forEach((_, idx) => {
    const dot = document.createElement('span');
    dot.className = idx === tourIndex
      ? 'h-1.5 w-6 rounded-full bg-pink-500 transition-all'
      : 'h-1.5 w-1.5 rounded-full bg-white/20 transition-all';
    tourDots.appendChild(dot);
  });
}

function hideSpeechBubble() {
  buddyBubble.classList.add('is-hidden');
  buddyShowBubbleBtn.classList.remove('hidden');
  buddyShowBubbleBtn.classList.add('flex');
  buddyCanvasContainer.style.cursor = 'pointer';
  requestAnimationFrame(() => syncCanvasToAnchor(true));
}

function showSpeechBubble() {
  buddyBubble.classList.remove('is-hidden');
  buddyShowBubbleBtn.classList.add('hidden');
  buddyShowBubbleBtn.classList.remove('flex');
  buddyCanvasContainer.style.cursor = '';
  requestAnimationFrame(() => syncCanvasToAnchor(true));
}

function triggerStartleAndShowBubble() {
  if (isTourActive || !buddyBubble.classList.contains('is-hidden')) return;
  buddyCanvasInner.classList.remove('is-startled');
  void buddyCanvasInner.offsetWidth;
  buddyCanvasInner.classList.add('is-startled');
  wavePulse = 1.05;
  setTimeout(() => showSpeechBubble(), 180);
}

buddyHideBubbleBtn.addEventListener('click', hideSpeechBubble);

let buddyPointerDown = null;
buddyCanvasContainer.addEventListener('pointerdown', e => {
  buddyPointerDown = { x: e.clientX, y: e.clientY };
});
buddyCanvasContainer.addEventListener('pointerup', e => {
  if (!buddyPointerDown) return;
  const dist = Math.hypot(e.clientX - buddyPointerDown.x, e.clientY - buddyPointerDown.y);
  buddyPointerDown = null;
  if (dist < 6) triggerStartleAndShowBubble();
});

buddyDiscordBtn.addEventListener('click', () => {
  if (isTourActive) endSiteTour();
  showSpeechBubble();
  const shouldShow = buddyDiscordCard.classList.contains('hidden');
  buddyDiscordCard.classList.toggle('hidden', !shouldShow);
  buddyMessageEl.textContent = shouldShow
    ? 'Come join our Discord server! Click below to jump right in:'
    : "Hey there! I'm Badespeak Buddy. Move your mouse around and I'll follow you!";
  wavePulse = 0.5;
  requestAnimationFrame(() => syncCanvasToAnchor(true));
});

function syncCanvasToAnchor(instant = false) {
  const targetEl = isTourActive ? tourBuddySlot : buddyCanvasCard;
  const rect = targetEl.getBoundingClientRect();
  const baseRect = buddyCanvasCard.getBoundingClientRect();
  if (baseRect.width === 0 || baseRect.height === 0) return;

  if (instant) buddyCanvasContainer.style.transition = 'none';

  buddyCanvasContainer.style.width = `${baseRect.width}px`;
  buddyCanvasContainer.style.height = `${baseRect.height}px`;
  buddyCanvasContainer.style.left = `${baseRect.left}px`;
  buddyCanvasContainer.style.top = `${baseRect.top}px`;

  if (isTourActive) {
    const dx = (rect.left + rect.width / 2) - (baseRect.left + baseRect.width / 2);
    const dy = (rect.top + rect.height / 2) - (baseRect.top + baseRect.height / 2);
    const scale = window.innerWidth >= 640 ? 1.58 : 1.25;
    buddyCanvasContainer.style.transform = `translate3d(${dx}px, ${dy}px, 0) scale(${scale})`;
  } else {
    buddyCanvasContainer.style.transform = 'translate3d(0, 0, 0) scale(1)';
  }

  if (instant) {
    void buddyCanvasContainer.offsetWidth;
    buddyCanvasContainer.style.transition = '';
  }
}

function startSiteTour() {
  if (isTourActive) return;
  buddyDiscordCard.classList.add('hidden');
  isTourActive = true;
  tourIndex = 0;
  renderTourStep();

  syncCanvasToAnchor(true);
  buddyBubble.classList.add('is-touring');
  buddyCanvasCard.classList.add('is-touring');
  tourBackdrop.classList.add('is-active');
  buddyCanvasContainer.classList.add('is-flying');

  requestAnimationFrame(() => {
    syncCanvasToAnchor(true);
    requestAnimationFrame(() => {
      syncCanvasToAnchor(false);
      wavePulse = 0.9;
    });
  });

  clearTimeout(tourPopTimer);
  clearTimeout(tourBobTimer);
  tourPopTimer = setTimeout(() => {
    if (isTourActive) tourCardWrapper.classList.add('is-active');
  }, 360);
  tourBobTimer = setTimeout(() => {
    if (isTourActive) buddyCanvasContainer.classList.add('is-hovering-center');
  }, 920);
}

function endSiteTour() {
  if (!isTourActive) return;
  isTourActive = false;
  clearTimeout(tourPopTimer);
  clearTimeout(tourBobTimer);

  tourCardWrapper.classList.remove('is-active');
  buddyCanvasContainer.classList.remove('is-hovering-center');
  tourBackdrop.classList.remove('is-active');

  syncCanvasToAnchor(false);
  wavePulse = 0.5;

  setTimeout(() => {
    if (!isTourActive) {
      buddyCanvasContainer.classList.remove('is-flying');
      buddyCanvasCard.classList.remove('is-touring');
      buddyBubble.classList.remove('is-touring');
      syncCanvasToAnchor(true);
    }
  }, 900);
}

buddyTourBtn.addEventListener('click', startSiteTour);
tourCloseX.addEventListener('click', endSiteTour);
tourBackdrop.addEventListener('click', endSiteTour);
window.addEventListener('keydown', e => {
  if (e.key === 'Escape' && isTourActive) endSiteTour();
});
tourPrevBtn.addEventListener('click', () => {
  if (tourIndex > 0) { tourIndex--; renderTourStep(); wavePulse = 0.45; }
});
tourNextBtn.addEventListener('click', () => {
  if (tourIndex < TOUR_STEPS.length - 1) { tourIndex++; renderTourStep(); wavePulse = 0.55; }
  else endSiteTour();
});

const DEFAULT_CAM_Z = 5.2;
const TARGET_MODEL_SIZE = 2.38;

const scene = new THREE.Scene();
const initW = buddyCanvasCard.clientWidth || 296;
const initH = buddyCanvasCard.clientHeight || 296;

const camera = new THREE.PerspectiveCamera(32, initW / initH, 0.05, 50);
camera.position.set(0, 0.08, DEFAULT_CAM_Z);
camera.lookAt(0, 0, 0);

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
renderer.setSize(initW, initH);
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.18;
buddyCanvasInner.appendChild(renderer.domElement);

scene.add(new THREE.AmbientLight(0xffffff, 0.7));
const keyLight = new THREE.DirectionalLight(0xfff0f5, 2.25);
keyLight.position.set(3.2, 4.2, 5.2);
scene.add(keyLight);
const fillLight = new THREE.DirectionalLight(0x88b4ff, 0.95);
fillLight.position.set(-4.2, 1.2, 2.5);
scene.add(fillLight);
const rimLight = new THREE.PointLight(0xff2e7a, 6.4, 14, 1.5);
rimLight.position.set(0, 1.8, -3.0);
scene.add(rimLight);

let currentRoot = null;
let activeHeadPivot = null;
let basePivotRot = new THREE.Euler(0, 0, 0);

function normalizeAndCenter(object, targetSize = TARGET_MODEL_SIZE) {
  object.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(object);
  const center = new THREE.Vector3();
  const size = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);
  const maxDim = Math.max(size.x, size.y, size.z) || 1;
  object.scale.multiplyScalar(targetSize / maxDim);
  object.updateMatrixWorld(true);
  box.setFromObject(object);
  box.getCenter(center);
  object.position.sub(center);
}

const dracoLoader = new DRACOLoader();
dracoLoader.setDecoderPath('https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/libs/draco/');

const gltfLoader = new GLTFLoader();
gltfLoader.setDRACOLoader(dracoLoader);

function createPlaceholderBuddy() {
  const root = new THREE.Group();
  const headPivot = new THREE.Group();
  headPivot.name = 'Head_Pivot';
  root.add(headPivot);

  const shellMat = new THREE.MeshStandardMaterial({ color: 0xe36274, roughness: 0.4, metalness: 0.1 });
  const bezelMat = new THREE.MeshStandardMaterial({ color: 0x16161b, roughness: 0.32, metalness: 0.25 });
  const screenMat = new THREE.MeshStandardMaterial({ color: 0x121216, roughness: 0.16, metalness: 0.45 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0xff8ab0, emissive: 0xff2e7a, emissiveIntensity: 1.5 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.65, 1.2), shellMat);
  headPivot.add(body);

  const bezel = new THREE.Mesh(new THREE.BoxGeometry(1.62, 1.36, 0.1), bezelMat);
  bezel.position.set(0, 0.03, 0.58);
  headPivot.add(bezel);

  const screen = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.96, 0.06), screenMat);
  screen.position.set(0, 0.14, 0.62);
  headPivot.add(screen);

  const eyeGeo = new THREE.CircleGeometry(0.175, 32);
  const eyeL = new THREE.Mesh(eyeGeo, eyeMat);
  eyeL.position.set(-0.24, 0.15, 0.66);
  const eyeR = new THREE.Mesh(eyeGeo, eyeMat);
  eyeR.position.set(0.24, 0.15, 0.66);
  headPivot.add(eyeL, eyeR);

  normalizeAndCenter(root, TARGET_MODEL_SIZE);
  return { root, headPivot };
}

function clearCurrentModel() {
  if (currentRoot) {
    scene.remove(currentRoot);
    currentRoot = null;
  }
  activeHeadPivot = null;
}

function initPlaceholder() {
  clearCurrentModel();
  const { root, headPivot } = createPlaceholderBuddy();
  scene.add(root);
  currentRoot = root;
  activeHeadPivot = headPivot;
  basePivotRot.copy(headPivot.rotation);
  buddyModelLabel.textContent = 'Badespeak Buddy';
}

function loadBuddyFromURL(url) {
  gltfLoader.load(
    url,
    gltf => {
      clearCurrentModel();
      const wrapper = new THREE.Group();
      const model = gltf.scene;
      wrapper.add(model);
      normalizeAndCenter(wrapper, TARGET_MODEL_SIZE);
      scene.add(wrapper);
      currentRoot = wrapper;

      let foundPivot = null;
      model.traverse(o => {
        if (o.name === 'Head_Pivot' || o.name.toLowerCase() === 'head_pivot') foundPivot = o;
      });

      activeHeadPivot = foundPivot || wrapper;
      basePivotRot.copy(activeHeadPivot.rotation);
      buddyModelLabel.textContent = 'Badespeak Buddy';
    },
    undefined,
    () => {
      initPlaceholder();
    }
  );
}

const mouse = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
let hasMovedMouse = false;
const smooth = { x: 0, y: 0 };

window.addEventListener('pointermove', e => {
  mouse.x = e.clientX;
  mouse.y = e.clientY;
  hasMovedMouse = true;
});

function handleResize() {
  syncCanvasToAnchor(true);
  const w = buddyCanvasCard.clientWidth || 296;
  const h = buddyCanvasCard.clientHeight || 296;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
}
window.addEventListener('resize', handleResize);

let clockTime = 0;
const DEADZONE_RADIUS = 130;

function animate() {
  requestAnimationFrame(animate);
  clockTime += 0.016;

  if (currentRoot && activeHeadPivot) {
    let targetX = 0;
    let targetY = 0;

    if (!isTourActive && hasMovedMouse) {
      const rect = buddyCanvasContainer.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;

      const dx = mouse.x - centerX;
      const dy = mouse.y - centerY;
      const dist = Math.hypot(dx, dy);

      if (dist > Math.min(DEADZONE_RADIUS, Math.min(rect.width, rect.height) * 0.45)) {
        const normX = Math.max(-1, Math.min(1, dx / Math.max(window.innerWidth * 0.45, 280)));
        const normY = Math.max(-1, Math.min(1, dy / Math.max(window.innerHeight * 0.45, 240)));

        targetX = normY * 0.28;
        targetY = normX * 0.42;
      }
    }

    smooth.x += (targetX - smooth.x) * 0.08;
    smooth.y += (targetY - smooth.y) * 0.08;

    let waveZ = 0;
    if (wavePulse > 0.01) {
      waveZ = Math.sin(clockTime * 20) * 0.14 * wavePulse;
      wavePulse *= 0.94;
    }

    activeHeadPivot.rotation.x = basePivotRot.x + smooth.x;
    activeHeadPivot.rotation.y = basePivotRot.y + smooth.y;
    activeHeadPivot.rotation.z = basePivotRot.z + waveZ;
  }

  renderer.render(scene, camera);
}

document.addEventListener('DOMContentLoaded', () => {
  buddyCanvasContainer.style.cursor = 'pointer';
  syncCanvasToAnchor(true);
});

window.addEventListener('load', () => {
  initPlaceholder();
  loadBuddyFromURL(GLB_URL);
  initHeroLogo3D();
  handleResize();
  animate();

  // Intro-Wände nach kurzem Moment nach oben & unten öffnen
  const introOverlay = document.getElementById('intro-overlay');
  if (introOverlay) {
    setTimeout(() => {
      introOverlay.classList.add('is-opening');
      setTimeout(() => {
        introOverlay.remove();
      }, 1200);
    }, 550);
  }
});

// =========================================================
// HERO 3D-LOGO (badespeaklogo-v1.glb) - rotiert nach rechts
// =========================================================
function initHeroLogo3D() {
  const container = document.getElementById('hero-logo-3d');
  if (!container) return;

  const w = container.clientWidth || 320;
  const h = container.clientHeight || 320;

  const logoScene = new THREE.Scene();
  const logoCamera = new THREE.PerspectiveCamera(32, w / h, 0.05, 50);
  logoCamera.position.set(0, 0, 5.2);
  logoCamera.lookAt(0, 0, 0);

  const logoRenderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  logoRenderer.setSize(w, h);
  logoRenderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  logoRenderer.outputColorSpace = THREE.SRGBColorSpace;
  logoRenderer.toneMapping = THREE.ACESFilmicToneMapping;
  logoRenderer.toneMappingExposure = 1.18;
  container.appendChild(logoRenderer.domElement);

  logoScene.add(new THREE.AmbientLight(0xffffff, 0.9));
  const logoKeyLight = new THREE.DirectionalLight(0xffffff, 2.1);
  logoKeyLight.position.set(3, 4, 5);
  logoScene.add(logoKeyLight);
  const logoFillLight = new THREE.DirectionalLight(0xff8ab8, 0.9);
  logoFillLight.position.set(-3.5, 1.5, 2.5);
  logoScene.add(logoFillLight);
  const logoRimLight = new THREE.PointLight(0xff2e7a, 4.5, 12, 1.5);
  logoRimLight.position.set(0, 1.5, -3);
  logoScene.add(logoRimLight);

  let logoWrapper = null;

  gltfLoader.load(
    HERO_LOGO_URL,
    gltf => {
      const wrapper = new THREE.Group();
      const model = gltf.scene;
      wrapper.add(model);
      normalizeAndCenter(wrapper, 2.45);
      logoScene.add(wrapper);
      logoWrapper = wrapper;
    },
    undefined,
    err => {
      console.error('Fehler beim Laden von badespeaklogo-v1.glb:', err);
    }
  );

  window.addEventListener('resize', () => {
    const nw = container.clientWidth || 320;
    const nh = container.clientHeight || 320;
    logoCamera.aspect = nw / nh;
    logoCamera.updateProjectionMatrix();
    logoRenderer.setSize(nw, nh);
  });

  function animateLogo() {
    requestAnimationFrame(animateLogo);
    if (logoWrapper) {
      // Sehr langsame Drehung nach rechts
      logoWrapper.rotation.y += 0.0025;
    }
    logoRenderer.render(logoScene, logoCamera);
  }
  animateLogo();
}