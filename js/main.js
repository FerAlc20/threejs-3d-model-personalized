import * as THREE from 'three';
import Stats from 'three/addons/libs/stats.module.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { FBXLoader } from 'three/addons/loaders/FBXLoader.js';
import { GUI } from 'three/addons/libs/lil-gui.module.min.js';

let camera, scene, renderer, stats, object, loader;
let mixer, activeAction;
const clock = new THREE.Clock();

const animationsToLoad = {
  '1': 'Catwalk Walk',
  '2': 'Capoeira',
  '3': 'Stepping Backward',
  '4': 'Jab Cross',
  '5': 'Jumping Down',
  '6': 'Brutal Assassination'
};

const loadedClips = {};

let params;       // 🔑 referencia a los parámetros del GUI
let guiControl;   // 🔑 referencia al control del GUI

init();

function init() {
  const container = document.createElement('div');
  document.body.appendChild(container);

  camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 1, 2000);
  camera.position.set(100, 200, 300);

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0xa0a0a0);
  scene.fog = new THREE.Fog(0xa0a0a0, 200, 1000);

  const hemiLight = new THREE.HemisphereLight(0xffffff, 0x444444, 5);
  hemiLight.position.set(0, 200, 0);
  scene.add(hemiLight);

  const dirLight = new THREE.DirectionalLight(0xffffff, 5);
  dirLight.position.set(0, 200, 100);
  dirLight.castShadow = true;
  scene.add(dirLight);

  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(2000, 2000),
    new THREE.MeshPhongMaterial({ color: 0x999999, depthWrite: false })
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.receiveShadow = true;
  scene.add(mesh);

  const grid = new THREE.GridHelper(2000, 20, 0x000000, 0x000000);
  grid.material.opacity = 0.2;
  grid.material.transparent = true;
  scene.add(grid);

  loader = new FBXLoader();

  // Base Erika Archer
  loader.load('models/fbx/Erika Archer.fbx', (group) => {
    object = group;
    scene.add(object);

    mixer = new THREE.AnimationMixer(object);

    // Cargar todas las animaciones sin skin
    Object.values(animationsToLoad).forEach((name) => {
      loader.load('models/fbx/' + name + '.fbx', (anim) => {
        if (anim.animations.length > 0) {
          loadedClips[name] = anim.animations[0];
        }
      });
    });
  });

  renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(window.devicePixelRatio);
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setAnimationLoop(animate);
  renderer.shadowMap.enabled = true;
  container.appendChild(renderer.domElement);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(0, 100, 0);
  controls.update();

  stats = new Stats();
  container.appendChild(stats.dom);

  window.addEventListener('resize', onWindowResize);

  // 🎹 Teclas
  window.addEventListener('keydown', (event) => {
    const name = animationsToLoad[event.key];
    if (name && loadedClips[name]) {
      playAnimation(name);
    }
  });

  // 🖱️ GUI
  const gui = new GUI();
  params = { animación: 'Catwalk Walk' };
  guiControl = gui.add(params, 'animación', Object.values(animationsToLoad))
    .name('Animación')
    .onChange((value) => {
      if (loadedClips[value]) {
        playAnimation(value);
      }
    });
}

function playAnimation(name) {
  const clip = loadedClips[name];
  if (!clip) return;

  const newAction = mixer.clipAction(clip);
  newAction.reset();
  newAction.setLoop(THREE.LoopRepeat);
  newAction.clampWhenFinished = false;
  newAction.enabled = true;

  if (activeAction) {
    activeAction.fadeOut(0.3);
    newAction.fadeIn(0.3).play();
  } else {
    newAction.play();
  }

  activeAction = newAction;

  // 🔑 Sincronizar menú con la animación activa
  if (params) {
    params.animación = name;
    if (guiControl) guiControl.updateDisplay();
  }
}

function onWindowResize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
}

function animate() {
  const delta = clock.getDelta();
  if (mixer) mixer.update(delta);
  renderer.render(scene, camera);
  stats.update();
}
