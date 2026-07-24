import * as THREE from 'three';

// -----------------------------------------------------------------
// 1. SCENE, CAMERA, & RENDERER SETUP
// -----------------------------------------------------------------
const scene = new THREE.Scene();
const skyColor = 0x111625; // Dark dusk sky
scene.background = new THREE.Color(skyColor);
scene.fog = new THREE.FogExp2(skyColor, 0.018);

const camera = new THREE.PerspectiveCamera(65, window.innerWidth / window.innerHeight, 0.1, 200);
camera.position.set(0, 3.8, 8);
camera.lookAt(0, 1, -10);

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);

// -----------------------------------------------------------------
// 2. LIGHTING
// -----------------------------------------------------------------
const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
scene.add(ambientLight);

const dirLight = new THREE.DirectionalLight(0xfffaed, 1.2);
dirLight.position.set(20, 40, 20);
dirLight.castShadow = true;
dirLight.shadow.mapSize.width = 1024;
dirLight.shadow.mapSize.height = 1024;
dirLight.shadow.camera.near = 0.5;
dirLight.shadow.camera.far = 100;
dirLight.shadow.camera.left = -15;
dirLight.shadow.camera.right = 15;
scene.add(dirLight);

// -----------------------------------------------------------------
// 3. HIGHWAY & ENVIRONMENT BUILDER
// -----------------------------------------------------------------
const roadWidth = 14;
const roadLength = 200;

// Main Asphalt Road
const roadGeo = new THREE.PlaneGeometry(roadWidth, roadLength);
const roadMat = new THREE.MeshStandardMaterial({ color: 0x222225, roughness: 0.8 });
const road = new THREE.Mesh(roadGeo, roadMat);
road.rotation.x = -Math.PI / 2;
road.position.z = -50;
road.receiveShadow = true;
scene.add(road);

// Grass Shoulders
const grassGeo = new THREE.PlaneGeometry(100, roadLength);
const grassMat = new THREE.MeshStandardMaterial({ color: 0x1b3b1a, roughness: 0.9 });

const leftGrass = new THREE.Mesh(grassGeo, grassMat);
leftGrass.rotation.x = -Math.PI / 2;
leftGrass.position.set(-57, -0.05, -50);
scene.add(leftGrass);

const rightGrass = new THREE.Mesh(grassGeo, grassMat);
rightGrass.rotation.x = -Math.PI / 2;
rightGrass.position.set(57, -0.05, -50);
scene.add(rightGrass);

// Guardrails
const railGeo = new THREE.BoxGeometry(0.3, 0.8, roadLength);
const railMat = new THREE.MeshStandardMaterial({ color: 0x888899, metalness: 0.8, roughness: 0.3 });

const leftRail = new THREE.Mesh(railGeo, railMat);
leftRail.position.set(-roadWidth / 2 - 0.2, 0.4, -50);
scene.add(leftRail);

const rightRail = new THREE.Mesh(railGeo, railMat);
rightRail.position.set(roadWidth / 2 + 0.2, 0.4, -50);
scene.add(rightRail);

// Scrolling Road Markings (Lanes)
const laneDashes = [];
const dashGeo = new THREE.PlaneGeometry(0.2, 2.5);
const dashMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

const lanePositions = [-3.5, 0, 3.5];
for (let z = -140; z < 20; z += 6) {
  lanePositions.forEach(xPos => {
    const dash = new THREE.Mesh(dashGeo, dashMat);
    dash.rotation.x = -Math.PI / 2;
    dash.position.set(xPos, 0.02, z);
    scene.add(dash);
    laneDashes.push(dash);
  });
}

// Scenery Props (Street Lights)
const streetLights = [];
function createStreetLight(x, z) {
  const group = new THREE.Group();
  
  // Pole
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.1, 6),
    new THREE.MeshStandardMaterial({ color: 0x333333, metalness: 0.8 })
  );
  pole.position.y = 3;
  group.add(pole);

  // Lamp Head
  const lamp = new THREE.Mesh(
    new THREE.BoxGeometry(0.4, 0.2, 0.8),
    new THREE.MeshBasicMaterial({ color: 0xffeedd })
  );
  lamp.position.set(x > 0 ? -0.4 : 0.4, 6, 0);
  group.add(lamp);

  group.position.set(x, 0, z);
  return group;
}

for (let z = -140; z < 20; z += 25) {
  const leftLight = createStreetLight(-roadWidth / 2 - 1.2, z);
  const rightLight = createStreetLight(roadWidth / 2 + 1.2, z);
  scene.add(leftLight);
  scene.add(rightLight);
  streetLights.push(leftLight, rightLight);
}

// -----------------------------------------------------------------
// 4. PROCEDURAL CAR BUILDER
// -----------------------------------------------------------------
function createCar(colorHex, isPlayer = false) {
  const carGroup = new THREE.Group();

  // Car Body
  const bodyMat = new THREE.MeshStandardMaterial({
    color: colorHex,
    metalness: 0.6,
    roughness: 0.2
  });
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.65, 3.2), bodyMat);
  body.position.y = 0.55;
  body.castShadow = true;
  carGroup.add(body);

  // Cabin / Glass
  const cabinMat = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.1 });
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.5, 1.6), cabinMat);
  cabin.position.set(0, 1.0, -0.2);
  cabin.castShadow = true;
  carGroup.add(cabin);

  // Wheels
  const wheelGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.25, 16);
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.9 });
  wheelGeo.rotateZ(Math.PI / 2);

  const wheelOffsetPositions = [
    [-0.85, 0.32, 1.0],
    [0.85, 0.32, 1.0],
    [-0.85, 0.32, -1.0],
    [0.85, 0.32, -1.0]
  ];

  wheelOffsetPositions.forEach(pos => {
    const wheel = new THREE.Mesh(wheelGeo, wheelMat);
    wheel.position.set(...pos);
    wheel.castShadow = true;
    carGroup.add(wheel);
  });

  // Lights
  const headlightMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const taillightMat = new THREE.MeshBasicMaterial({ color: 0xff0000 });

  const headlightL = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.15, 0.1), headlightMat);
  const headlightR = headlightL.clone();
  headlightL.position.set(-0.55, 0.55, -1.61);
  headlightR.position.set(0.55, 0.55, -1.61);
  carGroup.add(headlightL, headlightR);

  const taillightL = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.15, 0.1), taillightMat);
  const taillightR = taillightL.clone();
  taillightL.position.set(-0.55, 0.55, 1.61);
  taillightR.position.set(0.55, 0.55, 1.61);
  carGroup.add(taillightL, taillightR);

  // Headlight Beams for Player
  if (isPlayer) {
    const spotL = new THREE.SpotLight(0xffffff, 4, 25, Math.PI / 6, 0.5);
    spotL.position.set(-0.55, 0.6, -1.6);
    spotL.target.position.set(-0.55, 0, -20);
    
    const spotR = spotL.clone();
    spotR.position.set(0.55, 0.6, -1.6);
    spotR.target.position.set(0.55, 0, -20);

    carGroup.add(spotL, spotL.target, spotR, spotR.target);
  }

  return carGroup;
}

// Instantiate Player Sports Car
const player = createCar(0x0066ff, true); // Metallic Blue
player.position.set(0, 0, 0);
scene.add(player);

// -----------------------------------------------------------------
// 5. GAME LOGIC, CONTROLS, & LOOP
// -----------------------------------------------------------------
const obstacles = [];
let isGameOver = false;
let score = 0;
let baseSpeed = 0.6;
const keys = { ArrowLeft: false, ArrowRight: false, a: false, d: false };

window.addEventListener('keydown', (e) => {
  keys[e.key] = true;
  if (e.key.toLowerCase() === 'r' && isGameOver) resetGame();
});
window.addEventListener('keyup', (e) => keys[e.key] = false);

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// Spawn Traffic
function spawnObstacle() {
  const colors = [0xcc0000, 0xe6b800, 0x555555, 0xffffff, 0x8800cc];
  const randomColor = colors[Math.floor(Math.random() * colors.length)];
  const obs = createCar(randomColor, false);

  // Pick a lane
  const lanes = [-5.2, -1.8, 1.8, 5.2];
  const laneX = lanes[Math.floor(Math.random() * lanes.length)];

  obs.position.set(laneX, 0, -100);
  scene.add(obs);
  obstacles.push(obs);
}

// Main Loop
function animate() {
  requestAnimationFrame(animate);
  if (isGameOver) return;

  const currentSpeed = baseSpeed + score * 0.005;

  // Player Steering & Banking (Leaning into turns)
  let targetRoll = 0;
  if ((keys.ArrowLeft || keys.a) && player.position.x > -5.5) {
    player.position.x -= 0.18;
    targetRoll = 0.12;
  }
  if ((keys.ArrowRight || keys.d) && player.position.x < 5.5) {
    player.position.x += 0.18;
    targetRoll = -0.12;
  }
  player.rotation.z += (targetRoll - player.rotation.z) * 0.15; // Smooth roll

  // Camera subtle follow tilt
  camera.position.x = player.position.x * 0.3;

  // Scroll Road Dashes (Simulate World Movement)
  laneDashes.forEach(dash => {
    dash.position.z += currentSpeed;
    if (dash.position.z > 10) dash.position.z -= 160;
  });

  // Scroll Scenery
  streetLights.forEach(light => {
    light.position.z += currentSpeed;
    if (light.position.z > 10) light.position.z -= 160;
  });

  // Spawn Traffic Randomly
  if (Math.random() < 0.03) {
    spawnObstacle();
  }

  // Update Obstacles & Check Collisions
  for (let i = obstacles.length - 1; i >= 0; i--) {
    const obs = obstacles[i];
    obs.position.z += currentSpeed * 0.65; // Oncoming traffic moves relative to player

    // Collision Box Check
    const dz = Math.abs(obs.position.z - player.position.z);
    const dx = Math.abs(obs.position.x - player.position.x);

    if (dz < 2.8 && dx < 1.4) {
      isGameOver = true;
      document.getElementById('gameover').style.display = 'block';
    }

    // Pass & Score
    if (obs.position.z > 10) {
      scene.remove(obs);
      obstacles.splice(i, 1);
      score += 10;
      document.getElementById('score').innerText = score;
    }
  }

  renderer.render(scene, camera);
}

// Reset Game
function resetGame() {
  isGameOver = false;
  score = 0;
  document.getElementById('score').innerText = score;
  document.getElementById('gameover').style.display = 'none';
  player.position.set(0, 0, 0);
  player.rotation.z = 0;
  
  obstacles.forEach(obs => scene.remove(obs));
  obstacles.length = 0;
}

animate();