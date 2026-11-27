import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const container = document.getElementById('scene-container');

// Cena e atmosfera noturna de parque
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x080d1a);
scene.fog = new THREE.FogExp2(0x080d1a, 0.0055);

// Câmera e renderizador com sombras e mapeamento de tom realista
const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 400);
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
orbit.maxPolarAngle = Math.PI / 2 - 0.05;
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
  new THREE.Vector3(0, 3.5, 30),      // Estação
  new THREE.Vector3(24, 24, 22),      // Subida principal (lift hill)
  new THREE.Vector3(34, 29, 0),       // Pico mais alto
  new THREE.Vector3(26, 5.5, -24),    // Queda rápida
  new THREE.Vector3(0, 17, -34),      // Colina de airtime
  new THREE.Vector3(-26, 4.5, -22),   // Segunda descida
  new THREE.Vector3(-34, 19, 2),      // Curva alta inclinada
  new THREE.Vector3(-22, 8, 26)       // Retorno suave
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
const tieMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.5, roughness: 0.3 });
const pillarMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.6, roughness: 0.4 });
const ledMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });

const tieSteps = 130;
for (let i = 0; i < tieSteps; i++) {
  const t = i / tieSteps;
  const pos = mainCurve.getPointAt(t);
  const tangent = mainCurve.getTangentAt(t).normalize();

  const tie = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.12, 0.24), tieMat);
  tie.position.copy(pos);
  tie.lookAt(pos.clone().add(tangent));
  scene.add(tie);

  if (i % 4 === 0) {
    const led = new THREE.Mesh(new THREE.SphereGeometry(0.11, 6, 6), ledMat);
    led.position.copy(pos).add(new THREE.Vector3(0, -0.45, 0));
    scene.add(led);
  }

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
function createCar(isLead, isLast = false) {
  const car = new THREE.Group();

  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0x0284c7,
    metalness: 0.65,
    roughness: 0.22
  });
  const darkMetalMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    metalness: 0.8,
    roughness: 0.3
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    metalness: 0.5,
    roughness: 0.25
  });
  const neonMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
  const seatMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.75
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x0ea5e9,
    metalness: 0.9,
    roughness: 0.1,
    transparent: true,
    opacity: 0.55
  });

  // 1. Piso inferior / Chassi estrutural
  const floor = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.18, 2.3), darkMetalMat);
  floor.position.set(0, 0.24, 0);
  floor.castShadow = true;
  car.add(floor);

  // 2. Laterais da carenagem com abertura para entrada e detalhes em neon/ouro
  [-0.66, 0.66].forEach((sideX) => {
    const frontWall = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.52, 0.75), bodyMat);
    frontWall.position.set(sideX, 0.54, 0.75);
    frontWall.castShadow = true;
    car.add(frontWall);

    const rearWall = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.58, 0.75), bodyMat);
    rearWall.position.set(sideX, 0.57, -0.75);
    rearWall.castShadow = true;
    car.add(rearWall);

    const midSill = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.26, 0.8), bodyMat);
    midSill.position.set(sideX, 0.41, 0);
    car.add(midSill);

    const goldTrim = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.07, 2.28), accentMat);
    goldTrim.position.set(sideX, 0.76, 0);
    car.add(goldTrim);

    const neonStrip = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.045, 2.2), neonMat);
    neonStrip.position.set(sideX, 0.34, 0);
    car.add(neonStrip);
  });

  // 3. Painel frontal e traseiro do vagão
  const frontBulkhead = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.52, 0.22), bodyMat);
  frontBulkhead.position.set(0, 0.54, 1.05);
  car.add(frontBulkhead);

  const rearBulkhead = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.65, 0.22), bodyMat);
  rearBulkhead.position.set(0, 0.6, -1.05);
  car.add(rearBulkhead);

  // 4. Assentos duplos com encosto alto e apoio de cabeça
  [-0.34, 0.34].forEach((seatX) => {
    const cushion = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.14, 0.58), seatMat);
    cushion.position.set(seatX, 0.38, -0.15);
    car.add(cushion);

    const backrest = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.62, 0.16), seatMat);
    backrest.position.set(seatX, 0.68, -0.42);
    backrest.rotation.x = -0.15;
    car.add(backrest);

    const headrest = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.22, 0.16), accentMat);
    headrest.position.set(seatX, 1.04, -0.47);
    headrest.rotation.x = -0.15;
    car.add(headrest);
  });

  // 5. Barras de segurança individuais
  const barMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    metalness: 0.85,
    roughness: 0.15
  });
  [-0.34, 0.34].forEach((seatX) => {
    const lapBar = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.46, 10), barMat);
    lapBar.rotation.z = Math.PI / 2;
    lapBar.position.set(seatX, 0.72, 0.22);
    car.add(lapBar);

    [-0.21, 0.21].forEach((armOffset) => {
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.42, 8), barMat);
      arm.rotation.x = Math.PI / 3;
      arm.position.set(seatX + armOffset, 0.62, 0.38);
      car.add(arm);
    });
  });

  // 6. Rodas encaixadas nos dois trilhos com calotas
  const wheelGeo = new THREE.CylinderGeometry(0.17, 0.17, 0.12, 14);
  const wheelOffsets = [
    [-0.65, 0.14, 0.78],
    [0.65, 0.14, 0.78],
    [-0.65, 0.14, -0.78],
    [0.65, 0.14, -0.78]
  ];
  wheelOffsets.forEach(([wx, wy, wz]) => {
    const wheel = new THREE.Mesh(wheelGeo, darkMetalMat);
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(wx, wy, wz);
    car.add(wheel);

    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.13, 10), accentMat);
    hub.rotation.z = Math.PI / 2;
    hub.position.set(wx, wy, wz);
    car.add(hub);
  });

  // Engate entre vagões
  if (!isLast) {
    const coupler = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.12, 0.55), darkMetalMat);
    coupler.position.set(0, 0.24, -1.35);
    car.add(coupler);
  }

  // 7. Bico aerodinâmico + para-brisas + faróis duplos + luz real no primeiro vagão
  if (isLead) {
    const noseLower = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.36, 0.85), bodyMat);
    noseLower.position.set(0, 0.36, 1.48);
    noseLower.rotation.x = 0.18;
    noseLower.castShadow = true;
    car.add(noseLower);

    const bumper = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.68, 0.28, 16), darkMetalMat);
    bumper.position.set(0, 0.28, 1.78);
    car.add(bumper);

    const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.34, 0.06), glassMat);
    windshield.position.set(0, 0.86, 1.02);
    windshield.rotation.x = -0.55;
    car.add(windshield);

    const headlightMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    [-0.42, 0.42].forEach((hx) => {
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 12), headlightMat);
      lamp.position.set(hx, 0.44, 1.88);
      car.add(lamp);
    });

    const spotlight = new THREE.SpotLight(0xfef9c3, 65, 50, Math.PI / 4.5, 0.5, 1.1);
    spotlight.position.set(0, 0.65, 1.85);
    spotlight.target.position.set(0, 0.1, 14);
    car.add(spotlight);
    car.add(spotlight.target);
  }

  // 8. Aerofólio e lanternas vermelhas no último vagão
  if (isLast) {
    const spoilerWing = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.07, 0.32), accentMat);
    spoilerWing.position.set(0, 1.06, -1.12);
    spoilerWing.rotation.x = 0.15;
    car.add(spoilerWing);

    [-0.48, 0.48].forEach((sx) => {
      const strut = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.24, 0.18), darkMetalMat);
      strut.position.set(sx, 0.94, -1.1);
      car.add(strut);
    });

    const tailLightMat = new THREE.MeshBasicMaterial({ color: 0xf43f5e });
    [-0.45, 0.45].forEach((tx) => {
      const tailLamp = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.1, 0.06), tailLightMat);
      tailLamp.position.set(tx, 0.62, -1.17);
      car.add(tailLamp);
    });
  }

  return car;
}

// Trem com 3 vagões
const cars = [createCar(true, false), createCar(false, false), createCar(false, true)];
cars.forEach((c) => scene.add(c));

// Postes de luz decorativos ao redor do parque
const lampPositions = [
  [38, 34], [-38, 34], [38, -34], [-38, -34], [0, 44], [0, -44]
];
lampPositions.forEach(([lx, lz]) => {
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.2, 8, 8),
    new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.7 })
  );
  pole.position.set(lx, 4, lz);
  scene.add(pole);

  const bulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.45, 12, 12),
    new THREE.MeshBasicMaterial({ color: 0xfde68a })
  );
  bulb.position.set(lx, 8.2, lz);
  scene.add(bulb);
});

// Trilha sonora sintética (Web Audio API: arpeggio noturno + som dinâmico do trilho)
let audioCtx = null;
let soundEnabled = false;
let noteIndex = 0;
let noteTimer = null;
let trackGain = null;
let trackFilter = null;

const melodyNotes = [261.63, 329.63, 392.00, 493.88, 523.25, 493.88, 392.00, 329.63];

function playNote(freq) {
  if (!audioCtx || !soundEnabled) return;
  const now = audioCtx.currentTime;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();

  osc.type = 'triangle';
  osc.frequency.setValueAtTime(freq, now);

  gain.gain.setValueAtTime(0.001, now);
  gain.gain.exponentialRampToValueAtTime(0.045, now + 0.04);
  gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.36);

  osc.connect(gain);
  gain.connect(audioCtx.destination);

  osc.start(now);
  osc.stop(now + 0.38);
}

function startAudio() {
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    audioCtx = new AudioContextClass();

    // Ruído suave simulando o carrinho nos trilhos
    const bufferSize = audioCtx.sampleRate * 2;
    const noiseBuffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noiseSource = audioCtx.createBufferSource();
    noiseSource.buffer = noiseBuffer;
    noiseSource.loop = true;

    trackFilter = audioCtx.createBiquadFilter();
    trackFilter.type = 'bandpass';
    trackFilter.frequency.value = 260;
    trackFilter.Q.value = 1.4;

    trackGain = audioCtx.createGain();
    trackGain.gain.value = 0.0;

    noiseSource.connect(trackFilter);
    trackFilter.connect(trackGain);
    trackGain.connect(audioCtx.destination);
    noiseSource.start();
  }

  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }

  soundEnabled = true;
  if (trackGain) {
    trackGain.gain.setTargetAtTime(0.05, audioCtx.currentTime, 0.15);
  }

  clearInterval(noteTimer);
  noteTimer = setInterval(() => {
    if (!soundEnabled || speedMode === 0) return;
    const freq = melodyNotes[noteIndex % melodyNotes.length];
    playNote(freq);
    noteIndex++;
  }, 280);
}

function stopAudio() {
  soundEnabled = false;
  clearInterval(noteTimer);
  if (trackGain && audioCtx) {
    trackGain.gain.setTargetAtTime(0.0, audioCtx.currentTime, 0.1);
  }
}

function updateTrackSound(speedFactor) {
  if (!soundEnabled || !audioCtx || !trackFilter || !trackGain) return;
  const targetFreq = speedMode === 0 ? 140 : 220 + speedFactor * 420;
  const targetVol = speedMode === 0 ? 0.005 : Math.min(0.09, 0.02 + speedFactor * 0.04);
  trackFilter.frequency.setTargetAtTime(targetFreq, audioCtx.currentTime, 0.1);
  trackGain.gain.setTargetAtTime(targetVol, audioCtx.currentTime, 0.1);
}

// Controles de câmera, velocidade e som
let firstPerson = false;
let speedMode = 1; // 1 = Física Real, 2 = Turbo, 0 = Pausado
const speedLabels = ['⏸️ Pausado', '⚡ Velocidade: Realista', '🚀 Velocidade: Turbo'];

const cameraBtn = document.getElementById('camera-btn');
const speedBtn = document.getElementById('speed-btn');
const soundBtn = document.getElementById('sound-btn');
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

soundBtn.addEventListener('click', () => {
  if (!soundEnabled) {
    startAudio();
    soundBtn.textContent = '🔊 Som: Ligado';
    soundBtn.classList.add('active-sound');
  } else {
    stopAudio();
    soundBtn.textContent = '🔇 Som: Desligado';
    soundBtn.classList.remove('active-sound');
  }
});

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// Loop de animação com física de gravidade (acelera na descida, segura na subida)
let progress = 0;
const carSpacing = 0.023;

function animate() {
  requestAnimationFrame(animate);

  let activeFactor = 0;

  if (speedMode > 0) {
    const currentPos = mainCurve.getPointAt(progress);
    const heightFactor = Math.max(0.45, (32 - currentPos.y) / 22);
    const baseSpeed = speedMode === 1 ? 0.0011 : 0.0021;
    activeFactor = heightFactor * (speedMode === 2 ? 1.6 : 1.0);
    progress = (progress + baseSpeed * heightFactor) % 1;
  }

  updateTrackSound(activeFactor);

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
