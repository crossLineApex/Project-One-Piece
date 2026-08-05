import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { islandDatabase } from './globeDatabase.js'; 
import { cleanMeshName } from './common.js'; 
import { openCardOverlay } from './overlay.js';

// --- INITIALIZATION ---
const scene = new THREE.Scene();
scene.background = new THREE.Color('#e6dfd3');
const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
camera.position.set(0, 0, 5);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace; 
document.body.appendChild(renderer.domElement);

// --- ANIMATION & MODEL STATE ---
let globeModel = null; 
const clock = new THREE.Clock(); 

// --- LIGHTING ---
const ambientLight = new THREE.AmbientLight(0xfffbee, 1.2);
scene.add(ambientLight);

const sunLight = new THREE.DirectionalLight(0xfff5e6, 1.6); 
sunLight.position.set(6, 5, 5);
scene.add(sunLight);

const fillLight = new THREE.DirectionalLight(0xe2f0ff, 1.0); 
fillLight.position.set(-6, 2, -5); 
scene.add(fillLight);

// --- INTERACTION ---
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.enablePan = false;
controls.maxDistance = 7; 
controls.minDistance = 1.15; 

// --- RAYCASTING ---
const raycaster = new THREE.Raycaster();
const mouse = new THREE.Vector2();

const dracoLoader = new DRACOLoader();
dracoLoader.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.7/');

// --- LOAD GLOBE ---
const loader = new GLTFLoader();
loader.setDRACOLoader(dracoLoader);

const loaderElement = document.getElementById('loader');

loader.load(
  '/one-piece-cmprss-4.glb', 
  (gltf) => {
    globeModel = gltf.scene; 
    scene.add(globeModel);

    if (loaderElement) {
      loaderElement.classList.add('fade-out');
      setTimeout(() => loaderElement.remove(), 600); 
    }
  },
  (xhr) => {},
  (error) => {
    console.error('An error happened while loading the model:', error);
  }
);

// --- UNIFIED DESELECT & CLEANUP SYSTEM ---
/**
 * Clears active selection: reverts mesh glow, removes 3D label, and closes UI card.
 */
function deselectIsland() {
  // 1. Revert emissive highlight on active island
  if (currentlyHighlighted && currentlyHighlighted.material && currentlyHighlighted.material.emissive) {
    currentlyHighlighted.material.emissive.copy(originalEmissiveColor);
    currentlyHighlighted.material.emissiveIntensity = originalEmissiveIntensity;
    currentlyHighlighted = null;
  }

  // 2. Remove 3D floating label & stem line
  removeFloatingLabel();

  // 3. Remove DOM UI card overlay
  const card = document.getElementById('island-card');
  if (card) {
    card.remove();
  }
}

// --- DOUBLE TAP & SELECTION SYSTEM ---
function handleSelect(clientX, clientY) {
  if (!globeModel) return;

  const rect = renderer.domElement.getBoundingClientRect();
  mouse.x = ((clientX - rect.left) / rect.width) * 2 - 1;
  mouse.y = -((clientY - rect.top) / rect.height) * 2 + 1;

  raycaster.setFromCamera(mouse, camera);
  const intersects = raycaster.intersectObject(globeModel, true);

  if (intersects.length > 0) {
    const hitObject = intersects[0].object;

    // Parent traversal + name cleaning lookup
    let matchedMesh = null;
    let islandData = null;
    let current = hitObject;

    while (current && current !== scene) {
      const cleanedName = cleanMeshName(current.name);
      if (islandDatabase[cleanedName]) {
        matchedMesh = current;
        islandData = islandDatabase[cleanedName];
        break; 
      }
      current = current.parent; 
    }

    focusOnIsland(intersects[0].point, 2.2, 1.8, 0.25);

    if (islandData && matchedMesh) {
      // Clear previous selection states
      deselectIsland();

      // Apply new selection states
      triggerGlowEffect(matchedMesh);
      // focusOnIsland(intersects[0].point, 2.2, 1.8, 0.25);
      createFloatingLabel(intersects[0].point, islandData.title);
      
      // Pass deselectIsland as the close callback
      openCardOverlay(islandData, deselectIsland);
    } else {
      // Clicked unmapped mesh/ocean -> deselect
      deselectIsland();
    }
  } else {
    // Clicked empty space off the globe -> deselect
    deselectIsland();
  }
}

// --- FLOATING 3D LABEL SYSTEM ---
let currentLabelGroup = null;

/**
 * Creates a floating text-only title connected by a thin line to the clicked point.
 * @param {THREE.Vector3} hitPoint - Surface coordinate clicked
 * @param {string} titleText - Title of the island
 */
function createFloatingLabel(hitPoint, titleText) {
  removeFloatingLabel();

  currentLabelGroup = new THREE.Group();

  const normalDir = hitPoint.clone().normalize();
  const floatHeight = 0.22; 
  const labelPos = hitPoint.clone().add(normalDir.clone().multiplyScalar(floatHeight));

  // 1. Connecting line
  const lineGeometry = new THREE.BufferGeometry().setFromPoints([hitPoint, labelPos]);
  const lineMaterial = new THREE.LineBasicMaterial({
    color: 0xffaa00,
    transparent: true,
    opacity: 0.8
  });
  const leaderLine = new THREE.Line(lineGeometry, lineMaterial);
  currentLabelGroup.add(leaderLine);

  // 2. High-Resolution Canvas Texture
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  
  const fontSize = 25; // High font size for sharp texture rendering
  ctx.font = `Bold ${fontSize}px sans-serif`;
  const textWidth = ctx.measureText(titleText).width;

  canvas.width = Math.ceil(textWidth + 60);
  canvas.height = 128;

  ctx.font = `Bold ${fontSize}px sans-serif`;

  // Title Text with shadow
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  
  ctx.shadowColor = 'rgba(0, 0, 0, 0.9)';
  ctx.shadowBlur = 10;
  
  ctx.fillText(titleText, canvas.width / 2, canvas.height / 2);

  // 3. Convert canvas to Sprite texture
  const texture = new THREE.CanvasTexture(canvas);
  texture.minFilter = THREE.LinearFilter;
  
  const spriteMaterial = new THREE.SpriteMaterial({
    map: texture,
    depthTest: false,
    transparent: true
  });

  const sprite = new THREE.Sprite(spriteMaterial);
  sprite.position.copy(labelPos);

  // 4. Scale down sprite in 3D world space
  const aspect = canvas.width / canvas.height;
  const spriteHeight = 0.12; 
  sprite.scale.set(spriteHeight * aspect, spriteHeight, 1);

  currentLabelGroup.add(sprite);
  scene.add(currentLabelGroup);
}

/**
 * Disposes geometry/materials and removes the label group from scene.
 */
function removeFloatingLabel() {
  if (!currentLabelGroup) return;

  scene.remove(currentLabelGroup);

  currentLabelGroup.traverse((child) => {
    if (child.geometry) child.geometry.dispose();
    if (child.material) {
      if (child.material.map) child.material.map.dispose();
      child.material.dispose();
    }
  });

  currentLabelGroup = null;
}

// --- CAMERA FOCUS & ZOOM SYSTEM ---
let isFocusing = false;
let focusStartTime = 0;
let focusDuration = 1.8; 

const qStart = new THREE.Quaternion();
const qEnd = new THREE.Quaternion();
let startDistance = 5;
let targetDistance = 2.2; 

/**
 * Smoothly rotates the camera around the globe to center and zoom in on a point,
 * positioning the island slightly above screen center.
 * @param {THREE.Vector3} hitPoint - Exact 3D point clicked on the surface
 * @param {number} zoomDist - Final camera distance from center (Default: 2.2)
 * @param {number} speedDuration - Transition duration in seconds (Default: 1.8)
 * @param {number} offsetY - How high above center the island should be (0 = dead center, 0.25 = top half)
 */
function focusOnIsland(hitPoint, zoomDist = 2.2, speedDuration = 1.8, offsetY = 0.25) {
  if (!hitPoint) return;

  targetDistance = zoomDist;
  focusDuration = speedDuration;
  
  startDistance = camera.position.length();
  const startDir = camera.position.clone().normalize();
  
  const islandDir = hitPoint.clone().normalize();

  let worldUp = new THREE.Vector3(0, 1, 0);
  let localRight = new THREE.Vector3().crossVectors(worldUp, islandDir);
  
  if (localRight.lengthSq() < 0.001) {
    localRight.crossVectors(new THREE.Vector3(1, 0, 0), islandDir);
  }
  localRight.normalize();

  const localUp = new THREE.Vector3().crossVectors(islandDir, localRight).normalize();

  const targetDir = islandDir.clone().sub(localUp.clone().multiplyScalar(offsetY)).normalize();

  qStart.setFromUnitVectors(new THREE.Vector3(0, 0, 1), startDir);
  qEnd.setFromUnitVectors(new THREE.Vector3(0, 0, 1), targetDir);

  focusStartTime = clock.getElapsedTime();
  isFocusing = true;

  controls.enabled = false;
}

// --- EMISSIVE HIGHLIGHT EFFECT (PERSISTENT) ---
let currentlyHighlighted = null;
let originalEmissiveColor = new THREE.Color(0x000000);
let originalEmissiveIntensity = 0;

function triggerGlowEffect(mesh) {
  if (!mesh || !mesh.material) return;

  // Revert previous mesh highlight if active
  if (currentlyHighlighted && currentlyHighlighted.material && currentlyHighlighted.material.emissive) {
    currentlyHighlighted.material.emissive.copy(originalEmissiveColor);
    currentlyHighlighted.material.emissiveIntensity = originalEmissiveIntensity;
  }

  currentlyHighlighted = mesh;

  mesh.material = mesh.material.clone();

  if (mesh.material.emissive) {
    originalEmissiveColor.copy(mesh.material.emissive);
    originalEmissiveIntensity = mesh.material.emissiveIntensity || 0;

    if (mesh.material.emissive.getHex() === 0x000000 && mesh.material.color) {
      mesh.material.emissive.copy(mesh.material.color);
    }

    mesh.material.emissiveIntensity = 0.6;
    // Glow persists continuously until deselectIsland() is called
  }
}

// --- EVENT LISTENERS ---

// Desktop event listener for double-click selection
renderer.domElement.addEventListener('dblclick', (event) => {
  handleSelect(event.clientX, event.clientY);
});

// Mobile event listener for double-tap selection
let lastTap = 0;
let touchStartX = 0;
let touchStartY = 0;

renderer.domElement.addEventListener('touchstart', (event) => {
  if (event.touches.length === 1) {
    touchStartX = event.touches[0].clientX;
    touchStartY = event.touches[0].clientY;
  }
});

renderer.domElement.addEventListener('touchend', (event) => {
  if (event.touches.length > 0) return;

  const touch = event.changedTouches[0];
  const moveDistance = Math.hypot(
    touch.clientX - touchStartX, 
    touch.clientY - touchStartY
  );

  if (moveDistance > 10) return;

  const currentTime = new Date().getTime();
  const tapLength = currentTime - lastTap;

  if (tapLength < 300 && tapLength > 0) {
    handleSelect(touch.clientX, touch.clientY);
  }

  lastTap = currentTime;
});

// --- RENDER LOOP ---
function animate() {
  requestAnimationFrame(animate);

  const delta = clock.getDelta();

  // --- CAMERA FOCUS SMOOTH INTERPOLATION ---
  if (isFocusing) {
    const elapsedTime = clock.getElapsedTime() - focusStartTime;
    let progress = elapsedTime / focusDuration;

    if (progress >= 1) {
      progress = 1;
      isFocusing = false;
      controls.enabled = true;
    }

    const easeProgress = progress < 0.5
      ? 4 * progress * progress * progress
      : 1 - Math.pow(-2 * progress + 2, 3) / 2;

    const currentQ = qStart.clone().slerp(qEnd, easeProgress);
    const currentDir = new THREE.Vector3(0, 0, 1).applyQuaternion(currentQ);

    const currentDist = THREE.MathUtils.lerp(startDistance, targetDistance, easeProgress);

    camera.position.copy(currentDir.multiplyScalar(currentDist));
    controls.target.set(0, 0, 0);
  }

  controls.update(); 
  renderer.render(scene, camera);
}

// --- RESIZE HANDLER ---
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

animate();