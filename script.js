import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const container = document.getElementById('scene-container');

// Cena, céu e neblina suave
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x131b2e);
scene.fog = new THREE.FogExp2(0x131b2e, 0.008);

// Câmera e renderizador
const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 500);
camera.position.set(38, 26, 42);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
container.appendChild(renderer.domElement);

// Controles de toque/mouse para câmera externa
const orbit = new OrbitControls(camera, renderer.domElement);
orbit.enableDamping = true;
orbit.target.set(0, 8, 0);

// Iluminação
const ambientLight = new THREE.AmbientLight(0xffffff, 0.75);
scene.add(ambientLight);

const dirLight = new THREE.DirectionalLight(0xffedd5, 1.4);
dirLight.position.set(30, 50, 25);
scene.add(dirLight);

// Chão com grade
const groundGeo = new THREE.PlaneGeometry(240, 240);
const groundMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.9 });
const ground = new THREE.Mesh(groundGeo, groundMat);
ground.rotation.x = -Math.PI / 2;
scene.add(ground);

const grid = new THREE.GridHelper(240, 48, 0x334155, 0x1e293b);
grid.position.y = 0.02;
scene.add(grid);

// Pontos do circuito fechado da montanha-russa
const points = [
  new THREE.Vector3(0, 3, 25),
  new THREE.Vector3(22, 18, 18),   // Subida principal
  new THREE.Vector3(28, 22, 0),    // Topo alto
  new THREE.Vector3(20, 6, -20),   // Queda rápida
  new THREE.Vector3(0, 12, -28),   // Elevação curva
  new THREE.Vector3(-22, 4, -18),  // Baixada
  new THREE.Vector3(-28, 15, 2),   // Curva inclinada
  new THREE.Vector3(-18, 7, 22)    // Retorno para estação
];

const curve = new THREE.CatmullRomCurve3(points, true, 'catmullrom', 0.5);

// Trilho principal
const tubeGeo = new THREE.TubeGeometry(curve, 320, 0.35, 10, true);
const tubeMat = new THREE.MeshStandardMaterial({
  color: 0xf43f5e,
  metalness: 0.4,
  roughness: 0.3
});
const trackMesh = new THREE.Mesh(tubeGeo, tubeMat);
scene.add(trackMesh);

// Dormentes e pilares de sustentação ao longo do trilho
const pillarMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.5, roughness: 0.5 });
const tieMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.4 });

const steps = 90;
for (let i = 0; i < steps; i++) {
  const t = i / steps;
  const pos = curve.getPointAt(t);
  const tangent = curve.getTangentAt(t).normalize();

  // Dormente transversal
  const tieGeo = new THREE.BoxGeometry(1.6, 0.18, 0.35);
  const tie = new THREE.Mesh(tieGeo, tieMat);
  tie.position.copy(pos);
  tie.lookAt(pos.clone().add(tangent));
  scene.add(tie);

  // Pilar vertical até o chão a cada 3 dormentes
  if (i % 3 === 0 && pos.y > 0.5) {
    const pillarGeo = new THREE.CylinderGeometry(0.16, 0.22, pos.y, 8);
    const pillar = new THREE.Mesh(pillarGeo, pillarMat);
    pillar.position.set(pos.x, pos.y / 2, pos.z);
    scene.add(pillar);
  }
}

// Carrinho 3D
const cartGroup = new THREE.Group();

const bodyGeo = new THREE.BoxGeometry(1.5, 0.85, 2.5);
const bodyMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.3, roughness: 0.25 });
const cartBody = new THREE.Mesh(bodyGeo, bodyMat);
cartBody.position.y = 0.55;
cartGroup.add(cartBody);

const noseGeo = new THREE.BoxGeometry(1.3, 0.55, 0.7);
const noseMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24 });
const cartNose = new THREE.Mesh(noseGeo, noseMat);
cartNose.position.set(0, 0.45, 1.4);
cartGroup.add(cartNose);

scene.add(cartGroup);

// Estados de câmera e velocidade
let firstPerson = false;
let speedMode = 1; // 1 = Normal, 2 = Rápido, 0 = Pausado
const speeds = [0, 0.0014, 0.0028];
const speedLabels = ['⏸️ Pausado', '⚡ Velocidade: Normal', '🚀 Velocidade: Turbo'];

const cameraBtn = document.getElementById('camera-btn');
const speedBtn = document.getElementById('speed-btn');

cameraBtn.addEventListener('click', () => {
  firstPerson = !firstPerson;
  cameraBtn.textContent = firstPerson ? '🎢 Visão: No Carrinho' : '🎥 Visão: Externa';
  orbit.enabled = !firstPerson;
  if (!firstPerson) {
    camera.position.set(38, 26, 42);
    orbit.target.set(0, 8, 0);
  }
});

speedBtn.addEventListener('click', () => {
  speedMode = (speedMode + 1) % speeds.length;
  speedBtn.textContent = speedLabels[speedMode];
});

// Ajuste ao girar ou redimensionar tela
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// Loop de animação
let progress = 0;
const upVector = new THREE.Vector3(0, 1, 0);

function animate() {
  requestAnimationFrame(animate);

  progress = (progress + speeds[speedMode]) % 1;

  const currentPos = curve.getPointAt(progress);
  const nextPos = curve.getPointAt((progress + 0.005) % 1);

  cartGroup.position.copy(currentPos);
  cartGroup.lookAt(nextPos);

  if (firstPerson) {
    // Posiciona a câmera logo acima do carrinho olhando para frente no trilho
    const lookAheadPos = curve.getPointAt((progress + 0.03) % 1);
    camera.position.copy(currentPos).add(new THREE.Vector3(0, 1.45, 0));
    camera.lookAt(lookAheadPos.clone().add(new THREE.Vector3(0, 1.1, 0)));
  } else {
    orbit.update();
  }

  renderer.render(scene, camera);
}

animate();

