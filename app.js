import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';

const GLB_URL = "./assets/Badespeakbuddy-v1.glb";
const HERO_LOGO_URL = "./assets/badespeaklogo-v1.glb";
const DISCORD_GUILD_ID = "1484684578852569178";

// Lege diese MP3-Dateien in deinen Ordner ./assets/sounds/
const TENSE_SOUNDS = {
  green: "./assets/sounds/green.mp3",
  aloneRamp: "./assets/sounds/me_say_alone.mp3",
  keyboard: "./assets/sounds/keyboard.mp3",
  beyblade: "./assets/sounds/beyblade.mp3",
  flugsound: "./assets/sounds/Flugsound.mp3"
};

let activeAudio = null;
function playTenseSound(key, volume = 0.45) {
  const src = TENSE_SOUNDS[key];
  if (!src) return;
  try {
    if (activeAudio) {
      activeAudio.pause();
      activeAudio.currentTime = 0;
    }
    activeAudio = new Audio(src);
    activeAudio.volume = volume;
    activeAudio.play().catch(() => {
      // Browser hat Autoplay blockiert oder Datei fehlt in ./assets/sounds/
    });
  } catch (err) {
    console.warn("Sound konnte nicht abgespielt werden:", err);
  }
}

const TOUR_STEPS = [
  {
    badge: "Step 1 of 3",
    title: "Our History",
    body: "BADESPEAK used to be a TeamSpeak server where friends played CS:GO, Minecraft, and various other games. Since 2026, we moved to Discord and built an active daily community."
  },
  {
    badge: "Step 2 of 3",
    title: "Inside This Website",
    body: "Explore our server roles, @Miingostan clips and Spotify embeds, and the live online status of our Discord server."
  },
  {
    badge: "Step 3 of 3",
    title: "Join the Community",
    body: "Jump into Discord anytime via Buddy or the Join buttons — new faces are always welcome."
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
  tourPopTimer = setTimeout(() => { if (isTourActive) tourCardWrapper.classList.add('is-active'); }, 360);
  tourBobTimer = setTimeout(() => { if (isTourActive) buddyCanvasContainer.classList.add('is-hovering-center'); }, 920);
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
window.addEventListener('keydown', e => { if (e.key === 'Escape' && isTourActive) endSiteTour(); });
tourPrevBtn.addEventListener('click', () => { if (tourIndex > 0) { tourIndex--; renderTourStep(); wavePulse = 0.45; } });
tourNextBtn.addEventListener('click', () => { if (tourIndex < TOUR_STEPS.length - 1) { tourIndex++; renderTourStep(); wavePulse = 0.55; } else endSiteTour(); });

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
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0xff8ab0, emissive: 0xff2e7a, emissiveIntensity: 1.5 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.65, 1.2), shellMat);
  headPivot.add(body);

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
  if (currentRoot) scene.remove(currentRoot);
  currentRoot = null;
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
      wrapper.add(gltf.scene);
      normalizeAndCenter(wrapper, TARGET_MODEL_SIZE);
      scene.add(wrapper);
      currentRoot = wrapper;
      let foundPivot = null;
      gltf.scene.traverse(o => { if (o.name === 'Head_Pivot' || o.name.toLowerCase() === 'head_pivot') foundPivot = o; });
      activeHeadPivot = foundPivot || wrapper;
      basePivotRot.copy(activeHeadPivot.rotation);
      buddyModelLabel.textContent = 'Badespeak Buddy';
    },
    undefined,
    () => initPlaceholder()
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
      const dx = mouse.x - (rect.left + rect.width / 2);
      const dy = mouse.y - (rect.top + rect.height / 2);
      if (Math.hypot(dx, dy) > Math.min(DEADZONE_RADIUS, Math.min(rect.width, rect.height) * 0.45)) {
        targetX = Math.max(-1, Math.min(1, dy / Math.max(window.innerHeight * 0.45, 240))) * 0.28;
        targetY = Math.max(-1, Math.min(1, dx / Math.max(window.innerWidth * 0.45, 280))) * 0.42;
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

async function loadDiscordWidget() {
  const countEl = document.getElementById('discord-online-count');
  const listEl = document.getElementById('discord-members-list');
  const joinLink = document.getElementById('discord-join-link');
  if (!countEl || !listEl) return;

  try {
    const res = await fetch(`https://discord.com/api/guilds/${DISCORD_GUILD_ID}/widget.json`, { cache: 'no-store' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();

    const onlineCount = typeof data.presence_count === 'number' ? data.presence_count : 0;
    countEl.textContent = `${onlineCount} online on ${data.name || 'BADESPEAK'}`;
    if (data.instant_invite && joinLink) joinLink.href = data.instant_invite;

    const members = Array.isArray(data.members) ? data.members.slice(0, 12) : [];
    if (members.length === 0) {
      listEl.innerHTML = `<p class="discord-hint">No visible members online right now (or they are in voice).</p>`;
      return;
    }

    listEl.innerHTML = members.map(member => {
      const activity = member.game?.name ? `<div class="discord-member__game">${escapeHtml(member.game.name)}</div>` : '';
      return `
        <div class="discord-member">
          <img src="${escapeHtml(member.avatar_url)}" alt="${escapeHtml(member.username)}" loading="lazy" />
          <div style="min-width:0">
            <div class="discord-member__name">${escapeHtml(member.username)}</div>
            ${activity}
          </div>
        </div>
      `;
    }).join('');
  } catch {
    countEl.textContent = 'Widget disabled or unreachable';
    listEl.innerHTML = `
      <p class="discord-hint">
        Enable <strong>Server Settings → Widget → Enable Server Widget</strong> in Discord to show live members here.
      </p>
    `;
  }
}

function escapeHtml(str = '') {
  return String(str).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
}

document.addEventListener('DOMContentLoaded', () => {
  buddyCanvasContainer.style.cursor = 'pointer';
  syncCanvasToAnchor(true);
  loadDiscordWidget();
  setInterval(loadDiscordWidget, 60000);

  // Tense1983 Sound-Trigger verbinden
  const tickerBadge = document.querySelector('.hero-ticker__badge');
  if (tickerBadge) {
    tickerBadge.style.cursor = 'pointer';
    tickerBadge.title = 'Click for a CS:GO classic';
    tickerBadge.addEventListener('click', () => playTenseSound('green', 0.45));
  }

  const bangerSticker = document.querySelector('.cb-sticker');
  if (bangerSticker) {
    bangerSticker.style.pointerEvents = 'auto';
    bangerSticker.style.cursor = 'pointer';
    bangerSticker.title = 'Me say alone ramp!';
    bangerSticker.addEventListener('click', () => playTenseSound('aloneRamp', 0.45));
  }

  document.querySelectorAll('.role-card').forEach(card => {
    const title = card.querySelector('h3')?.textContent.trim().toLowerCase();
    if (title === 'badespeakowner') {
      card.style.cursor = 'pointer';
      card.title = 'Keyboard smash!';
      card.addEventListener('click', () => playTenseSound('keyboard', 0.35));
    }
  });

  // === Geheimes Easter Egg: Pinke LED in der Buddy-Sprechblase ===
  const buddyLed = document.querySelector('#buddy-bubble .bg-pink-500.rounded-full');
  let isUpsideDownChaos = false;
  let lettersPrepared = false;
  let lastLetterSound = 0;

  function playWhooshPop() {
    const now = performance.now();
    if (now - lastLetterSound < 65) return; // Spam-Schutz
    lastLetterSound = now;
    try {
      const sfx = new Audio(TENSE_SOUNDS.flugsound);
      sfx.volume = 0.4;
      sfx.play().catch(() => {});
    } catch {
      // Sound konnte nicht abgespielt werden
    }
  }

  function wrapAllTextInLetters() {
    if (lettersPrepared) return;
    lettersPrepared = true;
    const targets = document.querySelectorAll(
      'main h1, .hero-kicker, .hero-ticker span, section h2, section h3, section p, .section-eyebrow, .site-nav a, .shop-price, .shop-btn, .channel-banner span, .cmd-chip span'
    );
    targets.forEach(el => {
      if (el.closest('#buddy-widget-root')) return;
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null);
      const textNodes = [];
      let node;
      while ((node = walker.nextNode())) {
        if (node.nodeValue && node.nodeValue.trim().length > 0) {
          textNodes.push(node);
        }
      }
      textNodes.forEach(textNode => {
        const frag = document.createDocumentFragment();
        for (const ch of textNode.nodeValue) {
          if (ch === ' ' || ch === '\n' || ch === '\t') {
            frag.appendChild(document.createTextNode(ch));
          } else {
            const span = document.createElement('span');
            span.className = 'chaos-letter';
            span.textContent = ch;
            span.style.display = 'inline-block';
            frag.appendChild(span);
          }
        }
        textNode.parentNode.replaceChild(frag, textNode);
      });
    });
  }

  function spawnFlyingClone(letter) {
    const rect = letter.getBoundingClientRect();
    const computed = window.getComputedStyle(letter);

    const clone = document.createElement('span');
    clone.textContent = letter.textContent;
    clone.className = 'flying-letter-clone';
    clone.style.position = 'fixed';
    clone.style.left = `${rect.left}px`;
    clone.style.top = `${rect.top}px`;
    clone.style.fontFamily = computed.fontFamily;
    clone.style.fontSize = computed.fontSize;
    clone.style.fontWeight = computed.fontWeight;
    clone.style.color = computed.color;
    clone.style.lineHeight = '1';
    clone.style.margin = '0';
    clone.style.padding = '0';
    clone.style.pointerEvents = 'none';
    clone.style.zIndex = '99999';
    clone.style.willChange = 'transform, opacity';
    clone.style.transformOrigin = 'center center';
    clone.style.transform = 'translate3d(0, 0, 0) scale(1)';
    clone.style.opacity = '1';
    clone.style.transition = 'transform 0.65s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.65s ease-out';

    document.documentElement.appendChild(clone);

    const dx = (Math.random() - 0.5) * 140;
    const dy = (Math.random() - 0.5) * 140;
    const rot = (Math.random() - 0.5) * 90;

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        clone.style.transform = `translate3d(${dx}px, ${dy}px, 0) rotate(${rot}deg) scale(7.5)`;
        clone.style.opacity = '0';
      });
    });

    setTimeout(() => clone.remove(), 700);
  }

  if (buddyLed) {
    buddyLed.style.cursor = 'pointer';
    buddyLed.style.pointerEvents = 'auto';
    buddyLed.title = 'Do NOT press this LED...';

    buddyLed.addEventListener('click', (e) => {
      e.stopPropagation();
      isUpsideDownChaos = !isUpsideDownChaos;

      document.body.style.transition = 'transform 0.75s cubic-bezier(0.34, 1.56, 0.64, 1)';
      document.body.style.transformOrigin = 'center center';

      if (isUpsideDownChaos) {
        wrapAllTextInLetters();
        document.body.style.transform = 'rotate(180deg)';
        playWhooshPop();
      } else {
        document.body.style.transform = '';
        document.querySelectorAll('.chaos-letter.is-yeeted').forEach(l => {
          l.classList.remove('is-yeeted');
          l.style.opacity = '';
        });
        document.querySelectorAll('.flying-letter-clone').forEach(c => c.remove());
      }
    });
  }

  // Sauberer Klon-Flug: Ruckelfrei per GPU, ohne das Layout zu zerstören
  document.addEventListener('pointerover', (e) => {
    if (!isUpsideDownChaos) return;
    const letter = e.target.closest?.('.chaos-letter');
    if (!letter || letter.classList.contains('is-yeeted')) return;

    letter.classList.add('is-yeeted');
    spawnFlyingClone(letter);
    letter.style.opacity = '0';
    playWhooshPop();
  });

  const toastEl = document.getElementById('cmd-copy-toast');
  let toastTimer = null;
  document.querySelectorAll('.cmd-chip').forEach(btn => {
    btn.addEventListener('click', async () => {
      const cmd = btn.getAttribute('data-cmd');
      if (!cmd) return;
      try {
        await navigator.clipboard.writeText(cmd);
        if (toastEl) toastEl.textContent = `Copied "${cmd}" — paste it in Discord!`;
      } catch {
        if (toastEl) toastEl.textContent = `Type "${cmd}" in Discord to use it.`;
      }
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => {
        if (toastEl) toastEl.textContent = '';
      }, 2600);
    });
  });
});

window.addEventListener('load', () => {
  initPlaceholder();
  loadBuddyFromURL(GLB_URL);
  initHeroLogo3D();
  handleResize();
  animate();

  const introOverlay = document.getElementById('intro-overlay');
  if (introOverlay) {
    setTimeout(() => {
      introOverlay.classList.add('is-opening');
      setTimeout(() => introOverlay.remove(), 1200);
    }, 550);
  }
});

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
  let logoSpinBoost = 0;
  let isHoldingLogo = false;
  let holdSoundTimer = null;

  container.style.cursor = 'pointer';
  container.title = 'Hold to spin! (3s for a surprise)';

  const stopLogoHold = () => {
    isHoldingLogo = false;
    clearTimeout(holdSoundTimer);
    holdSoundTimer = null;
  };

  container.addEventListener('pointerdown', () => {
    isHoldingLogo = true;
    logoSpinBoost = Math.max(logoSpinBoost, 0.25);

    clearTimeout(holdSoundTimer);
    holdSoundTimer = setTimeout(() => {
      if (isHoldingLogo) {
        playTenseSound('beyblade', 0.5);
        logoSpinBoost = 0.65;
      }
    }, 3000);
  });

  window.addEventListener('pointerup', stopLogoHold);
  container.addEventListener('pointercancel', stopLogoHold);
  container.addEventListener('pointerleave', stopLogoHold);

  gltfLoader.load(
    HERO_LOGO_URL,
    gltf => {
      const wrapper = new THREE.Group();
      wrapper.add(gltf.scene);
      normalizeAndCenter(wrapper, 2.45);
      logoScene.add(wrapper);
      logoWrapper = wrapper;
    },
    undefined,
    err => console.error('Failed to load badespeaklogo-v1.glb:', err)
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
      if (isHoldingLogo) {
        logoSpinBoost = Math.min(logoSpinBoost + 0.015, 0.6);
      } else {
        logoSpinBoost *= 0.92;
        if (logoSpinBoost < 0.0005) logoSpinBoost = 0;
      }
      logoWrapper.rotation.y += 0.0025 + logoSpinBoost;
    }
    logoRenderer.render(logoScene, logoCamera);
  }
  animateLogo();
}
