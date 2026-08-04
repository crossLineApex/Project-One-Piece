import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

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

// --- ANIMATION & MODEL STATE (OPTIMIZATION) ---
let globeModel = null; // Top-level reference for zero-overhead animation access
const clock = new THREE.Clock(); // Provides frame-rate independent delta time

// --- LIGHTING ---
const ambientLight = new THREE.AmbientLight(0xfffbee, 1.2);
scene.add(ambientLight);

const sunLight = new THREE.DirectionalLight(0xfff5e6, 1.6); 
sunLight.position.set(6, 5, 5);
scene.add(sunLight);

const fillLight = new THREE.DirectionalLight(0xe2f0ff, 1.0); 
fillLight.position.set(-6, 2, -5); // Positioned opposite to the sunLight
scene.add(fillLight);

// --- INTERACTION ---
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;

//zoom controls
controls.maxDistance = 7; // Limit how far the camera can zoom out
controls.minDistance = 1.15; // Limit how close the camera can zoom in

// --- RAYCASTING & ISLAND METADATA ---
const raycaster = new THREE.Raycaster();
const mouse = new THREE.Vector2();

// Database mapping Blender mesh names to UI card information
const islandDatabase = {
  'elbaph-isl': {
    title: 'Elbaf',
    sea: 'New World',
    description: 'The legendary kingdom of giants known for its sacred tree, Warland culture, and immense warrior heritage.'
  }
  // You can add more islands here in the future!
  // 'alabasta-isl': { title: 'Alabasta', ... }
};

const dracoLoader = new DRACOLoader();
dracoLoader.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.7/');

// --- LOAD GLOBE & HANDLE LOADER HIDING ---
const loader = new GLTFLoader();
loader.setDRACOLoader(dracoLoader);

// Grab the DOM reference to your loader
const loaderElement = document.getElementById('loader');

loader.load(
  '/one-piece-cmprss-4.glb', 
  (gltf) => {
    globeModel = gltf.scene; // Store reference once loaded
    scene.add(globeModel);
    console.log('Globe loaded successfully');

    // Dismiss the loader screen smoothly
    if (loaderElement) {
      loaderElement.classList.add('fade-out');
      
      // Clean up DOM after the CSS transition finishes
      setTimeout(() => {
        loaderElement.remove();
      }, 600); 
    }
  },
  (xhr) => {
    console.log(`Loading: ${Math.round((xhr.loaded / xhr.total) * 100)}%`);
  },
  (error) => {
    console.error('An error happened while loading the model:', error);
    // Optional: Keep it spinning or add a fail state visual here
  }
);

// --- DOUBLE TAP & SELECTION SYSTEM ---
function handleSelect(clientX, clientY) {
  if (!globeModel) return;

  // 1. Convert screen tap coordinates to Normalized Device Coordinates (-1 to +1)
  const rect = renderer.domElement.getBoundingClientRect();
  mouse.x = ((clientX - rect.left) / rect.width) * 2 - 1;
  mouse.y = -((clientY - rect.top) / rect.height) * 2 + 1;

  // 2. Cast ray from camera into the 3D scene
  raycaster.setFromCamera(mouse, camera);

  // 3. Detect intersections against all children inside globeModel
  const intersects = raycaster.intersectObject(globeModel, true);

  if (intersects.length > 0) {
    const hitObject = intersects[0].object;
    console.log("Clicked mesh name:", hitObject.name);

    // Look up data using the mesh name from Blender
    const islandData = islandDatabase[hitObject.name];

    if (islandData) {
      triggerGlowEffect(hitObject);
      openCardOverlay(islandData);
    }
  }
}

// Emissive highlight state
let currentlyHighlighted = null;
let originalEmissiveColor = new THREE.Color(0x000000);
let originalEmissiveIntensity = 0;

function triggerGlowEffect(mesh) {
  if (!mesh || !mesh.material) return;

  // 1. Revert previous island if one was highlighted
  if (currentlyHighlighted && currentlyHighlighted.material.emissive) {
    currentlyHighlighted.material.emissive.copy(originalEmissiveColor);
    currentlyHighlighted.material.emissiveIntensity = originalEmissiveIntensity;
  }

  currentlyHighlighted = mesh;

  // 2. Clone material so changes don't affect other objects sharing it
  mesh.material = mesh.material.clone();

  if (mesh.material.emissive) {
    // Store original values so we can revert cleanly
    originalEmissiveColor.copy(mesh.material.emissive);
    originalEmissiveIntensity = mesh.material.emissiveIntensity || 0;

    // If original emissive is black, copy its natural base color so it brightens itself
    if (mesh.material.emissive.getHex() === 0x000000 && mesh.material.color) {
      mesh.material.emissive.copy(mesh.material.color);
    }

    // Boost intensity to create a simple, clean highlight
    mesh.material.emissiveIntensity = 0.6;

    // Revert back after 1 second
    setTimeout(() => {
      if (currentlyHighlighted === mesh) {
        mesh.material.emissive.copy(originalEmissiveColor);
        mesh.material.emissiveIntensity = originalEmissiveIntensity;
      }
    }, 1000);
  }
}

//Create or update HTML UI Card Overlay
function openCardOverlay(data) {
  let card = document.getElementById('island-card');
  
  if (!card) {
    card = document.createElement('div');
    card.id = 'island-card';
    card.style.cssText = `
      position: absolute;
      bottom: 30px;
      left: 50%;
      transform: translateX(-50%);
      background: rgba(20, 20, 20, 0.85);
      backdrop-filter: blur(8px);
      color: #fff;
      padding: 20px;
      border-radius: 12px;
      font-family: sans-serif;
      box-shadow: 0 10px 25px rgba(0,0,0,0.3);
      max-width: 320px;
      width: 90%;
      z-index: 100;
      border: 1px solid rgba(255,255,255,0.1);
    `;
    document.body.appendChild(card);
  }

  card.innerHTML = `
    <h2 style="margin:0 0 5px 0; color:#ffaa00;">${data.title}</h2>
    <span style="font-size:12px; text-transform:uppercase; color:#aaa;">${data.sea}</span>
    <p style="margin:10px 0 15px 0; font-size:14px; line-height:1.4;">${data.description}</p>
    <button onclick="document.getElementById('island-card').remove()" style="
      background:#ffaa00; border:none; color:#000; padding:6px 12px; 
      border-radius:6px; cursor:pointer; font-weight:bold; width:100%;
    ">Close</button>
  `;
}

// --- EVENT LISTENERS FOR DOUBLE TAP / CLICK ---

// Desktop Double-Click
renderer.domElement.addEventListener('dblclick', (event) => {
  handleSelect(event.clientX, event.clientY);
});

// Mobile Double-Tap Helper
let lastTap = 0;
renderer.domElement.addEventListener('touchend', (event) => {
  const currentTime = new Date().getTime();
  const tapLength = currentTime - lastTap;
  if (tapLength < 300 && tapLength > 0) {
    const touch = event.changedTouches[0];
    handleSelect(touch.clientX, touch.clientY);
  }
  lastTap = currentTime;
});

// --- RENDER LOOP ---
function animate() {
  requestAnimationFrame(animate);

  // Get time elapsed since the last frame (in seconds)
  const delta = clock.getDelta();

  // Rotate the globe continuously (0.08 radians/sec ≈ 1 full rotation every ~78 seconds)
  if (globeModel) {
    //globeModel.rotation.y += delta * 0.08; 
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