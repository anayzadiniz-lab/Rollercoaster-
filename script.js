import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const container = document.getElementById('scene-container');

// Cena e atmosfera noturna de parque
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x090d1a);
scene.fog = new THREE.FogExp2(0x090d1a, 0.0055);

// Câmera e renderizador com sombras e mapeamento de tom realista
const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 600);
camera.position.set(44, 28, 48);

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
container.appendChild(renderer.domElement);

// Controles da câmera externa
const orbit = new OrbitControls(camera, renderer.domElement);
orbit.enableDamping = true;
orbit.dampingFactor = 0.06;
orbit.maxPolarAngle = Math.PI / 2 - 0.03;
orbit.minDistance = 12;
orbit.maxDistance = 130;
orbit.target.set(0, 10, 0);

// Iluminação (lua + luz quente do parque + luz hemisférica)
const hemiLight = new THREE.HemisphereLight(0x93c5fd, 0x1e293b, 0.9);
scene.add(hemiLight);

const moonLight = new THREE.DirectionalLight(0xe0f2fe, 1.5);
moonLight.position.set(45, 70, 35);
moonLight.castShadow = true;
moonLight.shadow.mapSize.width = 1024;
moonLight.shadow.mapSize.height = 1024;
moonLight.shadow.camera.near = 10;
moonLight.shadow.camera.far = 180;
const d = 55;
moonLight.shadow.camera.left = -d;
moonLight.shadow.camera.right = d;
moonLight.shadow.camera.top = d;
moonLight.shadow.camera.bottom = -d;
scene.add(moonLight);

// Estrelas no céu
const starsGeo = new THREE.BufferGeometry();
const starCount = 900;
const starPositions = new Float32Array(starCount * 3);
for (let i = 0; i < starCount * 3; i += 3) {
  starPositions[i] = (Math.random() - 0.5) * 420;
  starPositions[i + 1] = Math.random() * 160 + 25;
  starPositions[i + 2] = (Math.random() - 0.5) * 420;
}
starsGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
const starsMat = new THREE.PointsMaterial({ color: 0xf8fafc, size: 0.65, transparent: true, opacity: 0.85 });
scene.add(new THREE.Points(starsGeo, starsMat));

// Chão do parque + caminhos iluminados
const groundGeo = new THREE.CircleGeometry(180, 64);
const groundMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.92, metalness: 0.05 });
const ground = new THREE.Mesh(groundGeo, groundMat);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

const ringGeo = new THREE.RingGeometry(42, 43.2, 64);
const ringMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide, transparent: true, opacity: 0.25 });
const ring = new THREE.Mesh(ringGeo, ringMat);
ring.rotation.x = -Math.PI / 2;
ring.position.y = 0.03;
scene.add(ring);

// Circuito com subida alta, queda radical e curvas amplas
const points = [
  new THREE.Vector3(0, 3.5, 30),     // Estação
  new THREE.Vector3(24, 24, 22),     // Subida principal (lift hill)
  new THREE.Vector3(34, 29, 0),      // Pico mais alto
  new THREE.Vector3(26, 5.5, -24),   // Queda rápida
  new THREE.Vector3(0, 17, -34),     // Colina de airtime
  new THREE.Vector3(-26, 4.5, -22),  // Segunda descida
  new THREE.Vector3(-34, 19, 2),     // Curva alta inclinada
  new THREE.Vector3(-22, 8, 26)      // Retorno suave
];

const mainCurve = new THREE.CatmullRomCurve3(points, true, 'catmullrom', 0.5);

// Gerar dois trilhos paralelos (esquerdo e direito) + vigas e pilares
const railOffset = 0.65;
const leftPoints = [];
const rightPoints = [];
const spinePoints = [];
const sampleCount = 260;
const worldUp = new THREE.Vector3(0, 1, 0);

for (let i = 0; i < sampleCount; i++) {
  const t = i / sampleCount;
  const pos = mainCurve.getPointAt(t);
  const tangent = mainCurve.getTangentAt(t).normalize();
  const side = new THREE.Vector3().crossVectors(tangent, worldUp).normalize();
  const localUp = new THREE.Vector3().crossVectors(side, tangent).normalize();

  leftPoints.push(pos.clone().addScaledVector(side, -railOffset));
  rightPoints.push(pos.clone().addScaledVector(side, railOffset));
  spinePoints.push(pos.clone().addScaledVector(localUp, -0.45));
}

const leftCurve = new THREE.CatmullRomCurve3(leftPoints, true);
const rightCurve = new THREE.CatmullRomCurve3(rightPoints, true);
const spineCurve = new THREE.CatmullRomCurve3(spinePoints, true);

const railMat = new THREE.MeshStandardMaterial({
  color: 0xf43f5e,
  metalness: 0.65,
  roughness: 0.22
});
const spineMat = new THREE.MeshStandardMaterial({
  color: 0xe11d48,
  metalness: 0.5,
  roughness: 0.35
});

const leftRail = new THREE.Mesh(new THREE.TubeGeometry(leftCurve, 360, 0.14, 8, true), railMat);
const rightRail = new THREE.Mesh(new THREE.TubeGeometry(rightCurve, 360, 0.14, 8, true), railMat);
const spineRail = new THREE.Mesh(new THREE.TubeGeometry(spineCurve, 360, 0.22, 8, true), spineMat);

leftRail.castShadow = true;
rightRail.castShadow = true;
spineRail.castShadow = true;
scene.add(leftRail, rightRail, spineRail);

// Travessas metálicas, luzes LED no trilho e pilares de sustentação
const tieMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.5, roughness: 0.3 });
const pillarMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.6, roughness: 0.4 });
const ledMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });

const tieSteps = 130;
for (let i = 0; i < tieSteps; i++) {
  const t = i / tieSteps;
  const pos = mainCurve.getPointAt(t);
  const tangent = mainCurve.getTangentAt(t).normalize();

  // Travessa ligando os dois trilhos
  const tie = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.12, 0.24), tieMat);
  tie.position.copy(pos);
  tie.lookAt(pos.clone().add(tangent));
  scene.add(tie);

  // Pequena luz decorativa a cada 4 travessas
  if (i % 4 === 0) {
    const led = new THREE.Mesh(new THREE.SphereGeometry(0.11, 6, 6), ledMat);
    led.position.copy(pos).add(new THREE.Vector3(0, -0.45, 0));
    scene.add(led);
  }

  // Pilar com base reforçada até o chão
  if (i % 4 === 0 && pos.y > 0.8) {
    const height = pos.y - 0.35;
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.26, height, 10), pillarMat);
    pillar.position.set(pos.x, height / 2, pos.z);
    pillar.castShadow = true;
    pillar.receiveShadow = true;
    scene.add(pillar);

    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.55, 0.35, 10), pillarMat);
    base.position.set(pos.x, 0.175, pos.z);
    scene.add(base);
  }
}

// Função para criar cada vagão detalhado
function createCar(isLead) {
  const car = new THREE.Group();

  // Chassi
  const chassis = new THREE.Mesh(
    new THREE.BoxGeometry(1.45, 0.55, 2.3),
    new THREE.MeshStandardMaterial({ color: 0x0284c7, metalness: 0.45, roughness: 0.25 })
  );
  chassis.position.y = 0.45;
  chassis.castShadow = true;
  car.add(chassis);

  // Laterais estilizadas
  const trim = new THREE.Mesh(
    new THREE.BoxGeometry(1.52, 0.16, 2.35),
    new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.6, roughness: 0.25 })
  );
  trim.position.y = 0.72;
  car.add(trim);

  // Bancos e encostos
  const seatMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 });
  const seat = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.45, 0.5), seatMat);
  seat.position.set(0, 0.85, -0.45);
  car.add(seat);

  // Barra de segurança
  const bar = new THREE.Mesh(
    new THREE.BoxGeometry(1.25, 0.08, 0.08),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.8, roughness: 0.2 })
  );
  bar.position.set(0, 0.95, 0.35);
  car.add(bar);

  // Rodas nos dois trilhos
  const wheelGeo = new THREE.CylinderGeometry(0.18, 0.18, 0.14, 12);
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5 });
  const wheelOffsets = [
    [-0.65, 0.12, 0.75],
    [0.65, 0.12, 0.75],
    [-0.65, 0.12, -0.75],
    [0.65, 0.12, -0.75]
  ];
  wheelOffsets.forEach(([wx, wy, wz]) => {
    const wheel = new THREE.Mesh(wheelGeo, wheelMat);
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(wx, wy, wz);
    car.add(wheel);
  });

  // Bico aerodinâmico + farol no primeiro vagão
  if (isLead) {
    const nose = new THREE.Mesh(
      new THREE.BoxGeometry(1.32, 0.45, 0.75),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.45, roughness: 0.2 })
    );
    nose.position.set(0, 0.42, 1.35);
    car.add(nose);

    const headlightMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.16, 10, 10),
      new THREE.MeshBasicMaterial({ color: 0xfef08a })
    );
    headlightMesh.position.set(0, 0.5, 1.72);
    car.add(headlightMesh);

    const spotLight = new THREE.SpotLight(0xfef9c3, 45, 45, Math.PI / 5, 0.45, 1.2);
    spotLight.position.set(0, 0.7, 1.6);
    spotLight.target.position.set(0, 0.2, 12);
    car.add(spotLight);
    car.add(spotLight.target);
  }

  return car;
}

// Trem com 3 vagões
const cars = [createCar(true), createCar(false), createCar(false)];
cars.forEach((c) => scene.add(c));

// Postes de luz decorativos ao redor do parque
const lampPositions = [
  [38, 34], [-38, 34], [38, -34], [-38, -34], [0, 44], [0, -44]
];
lampPositions.forEach(([lx, lz]) => {
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.2, 9, 8),
    new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.7 })
  );
  pole.position.set(lx, 4.5, lz);
  scene.add(pole);

  const bulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.45, 12, 12),
    new THREE.MeshBasicMaterial({ color: 0xfde68a })
  );
  bulb.position.set(lx, 9.2, lz);
  scene.add(bulb);
});

// Controles de câmera e velocidade
let firstPerson = false;
let speedMode = 1; // 1 = Física Real, 2 = Turbo, 0 = Pausado
const speedLabels = ['⏸️ Pausado', '⚡ Velocidade: Realista', '🚀 Velocidade: Turbo'];

const cameraBtn = document.getElementById('camera-btn');
const speedBtn = document.getElementById('speed-btn');
speedBtn.textContent = speedLabels[speedMode];

cameraBtn.addEventListener('click', () => {
  firstPerson = !firstPerson;
  cameraBtn.textContent = firstPerson ? '🎢 Visão: No Carrinho' : '🎥 Visão: Externa';
  orbit.enabled = !firstPerson;
  if (!firstPerson) {
    camera.position.set(44, 28, 48);
    orbit.target.set(0, 10, 0);
  }
});

speedBtn.addEventListener('click', () => {
  speedMode = (speedMode + 1) % speedLabels.length;
  speedBtn.textContent = speedLabels[speedMode];
});

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// Loop de animação com física de gravidade (acelera na descida, segura na subida)
let progress = 0;
const carSpacing = 0.017;

function animate() {
  requestAnimationFrame(animate);

  if (speedMode > 0) {
    const currentPos = mainCurve.getPointAt(progress);
    // Quanto mais baixo no trilho (queda), maior a velocidade cinética
    const heightFactor = Math.max(0.45, (32 - currentPos.y) / 22);
    const baseSpeed = speedMode === 1 ? 0.0011 : 0.0021;
    progress = (progress + baseSpeed * heightFactor) % 1;
  }

  // Posiciona cada um dos 3 vagões ao longo da curva
  cars.forEach((car, index) => {
    const t = (progress - index * carSpacing + 1) % 1;
    const pos = mainCurve.getPointAt(t);
    const nextPos = mainCurve.getPointAt((t + 0.004) % 1);
    car.position.copy(pos);
    car.lookAt(nextPos);
  });

  if (firstPerson) {
    const leadPos = mainCurve.getPointAt(progress);
    const lookAhead = mainCurve.getPointAt((progress + 0.032) % 1);
    camera.position.copy(leadPos).add(new THREE.Vector3(0, 1.55, 0));
    camera.lookAt(lookAhead.clone().add(new THREE.Vector3(0, 1.15, 0)));
  } else {
    orbit.update();
  }

  renderer.render(scene, camera);
}

animate();
