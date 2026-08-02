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

const dracoLoader = new DRACOLoader();
dracoLoader.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.7/');

// --- LOAD GLOBE & HANDLE LOADER HIDING ---
const loader = new GLTFLoader();
loader.setDRACOLoader(dracoLoader);

// Grab the DOM reference to your loader
const loaderElement = document.getElementById('loader');

loader.load(
  '/one-piece-cmprss.glb', 
  (gltf) => {
    const model = gltf.scene;
    scene.add(model);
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

// --- RENDER LOOP ---
function animate() {
  requestAnimationFrame(animate);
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