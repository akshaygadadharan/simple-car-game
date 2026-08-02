// main.js
import * as THREE from 'three';
import { createPlayer } from './player.js';
import { keys, resetKeys } from './input.js';
import { createWorld } from './world.js';
import { ChaseCamera } from './camera.js';
import { createTrack } from './track.js';
import { UIManager } from './ui.js';
import { createScenery } from './scenery.js';
import { SkidManager } from './skidmarks.js';
import { TrafficManager, DIFFICULTY_PRESETS } from './traffic.js';
import { AudioManager } from './audio.js';

// --- 0. Wire up the difficulty buttons first, independent of anything
// below, so they always work even if something later in this file throws. ---
const diffButtonsEarly = document.querySelectorAll('.diff-btn');
diffButtonsEarly.forEach(btn => {
    btn.addEventListener('click', () => {
        diffButtonsEarly.forEach(b => b.classList.remove('selected'));
        btn.classList.add('selected');
    });
});

// --- Global safety net: if anything below throws (e.g. the three.js CDN
// import failed to resolve), show a visible message instead of a silently
// dead page. ---
function showFatalLoadError(err) {
    console.error('Apex Loop failed to load:', err);
    const panel = document.querySelector('.start-panel');
    if (!panel) return;
    let box = document.getElementById('fatal-error-box');
    if (!box) {
        box = document.createElement('div');
        box.id = 'fatal-error-box';
        box.style.cssText = 'margin-top:16px;padding:14px;background:rgba(232,67,61,0.12);border:1px solid rgba(232,67,61,0.4);border-radius:3px;font-family:monospace;font-size:0.75rem;text-align:left;color:#e8e6e1;';
        panel.appendChild(box);
    }
    const msg = (err && err.message) ? err.message : String(err);
    box.textContent = 'Something failed to load. Check your internet connection or ad-blocker, then reload. Details: ' + msg;
}
window.addEventListener('error', (e) => showFatalLoadError(e.error || e.message));
window.addEventListener('unhandledrejection', (e) => showFatalLoadError(e.reason));

// 1. Setup Scene, Camera, and Renderer
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);

// 2. Initialize Core Systems
const chaseCam = new ChaseCamera(camera);
const ui = new UIManager();
const audioManager = new AudioManager();

// 3. Build the Environment & Track
createWorld(scene);
createTrack(scene);
const treePositions = createScenery(scene); // Returns tree coordinates for collisions

// 4. Add Lighting
const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
scene.add(ambientLight);

const dirLight = new THREE.DirectionalLight(0xffffff, 1);
dirLight.position.set(50, 100, 50);
dirLight.castShadow = true;
dirLight.shadow.camera.top = 150;
dirLight.shadow.camera.bottom = -150;
dirLight.shadow.camera.left = -150;
dirLight.shadow.camera.right = 150;
scene.add(dirLight);

// 5. Add Player
const player = createPlayer();
scene.add(player.mesh);

const STARTING_POSITION = new THREE.Vector3(90, 0, 0);
const STARTING_ROTATION_Y = 0;

// 6. Physics & Game State
let speed = 0;
const maxSpeed = 0.3;
const acceleration = 0.01;
const friction = 0.005;
const turnSpeed = 0.04;

let currentLap = 1;
let checkpoint = 0;
let isRacing = false;
let isCrashed = false;
let isFinished = false;
let currentDifficulty = 'medium';
let raceStartTime = 0;

const skidManager = new SkidManager(scene);
let traffic = new TrafficManager(scene, currentDifficulty);

// Helper vectors for tire skid calculations
const leftWheelWorldPos = new THREE.Vector3();
const rightWheelWorldPos = new THREE.Vector3();

// 7. DOM References
const startScreen = document.getElementById('start-screen');
const startBtn = document.getElementById('start-btn');
const countdownDisplay = document.getElementById('countdown-display');
const crashScreen = document.getElementById('crash-screen');
const crashLapEl = document.getElementById('crash-lap');
const restartBtn = document.getElementById('restart-btn');
const menuBtn = document.getElementById('menu-btn');
const finishScreen = document.getElementById('finish-screen');
const finishTimeEl = document.getElementById('finish-time');
const finishRestartBtn = document.getElementById('finish-restart-btn');
const finishMenuBtn = document.getElementById('finish-menu-btn');
// 8. Difficulty Selection — the visual toggle (highlighting the selected
// button) was already wired in the early section above so it works even
// if this script fails later; here we just add the game-state update on
// top of that same click.
diffButtonsEarly.forEach(btn => {
    btn.addEventListener('click', () => {
        currentDifficulty = btn.dataset.diff;
    });
});

// 9. Race Flow Helpers
function resetCarState() {
    speed = 0;
    currentLap = 1;
    checkpoint = 0;
    isCrashed = false;
    isFinished = false;
    player.mesh.position.copy(STARTING_POSITION);
    player.mesh.rotation.y = STARTING_ROTATION_Y;
    chaseCam.reset();
    skidManager.clear();
    resetKeys();
    ui.reset();
    ui.updateDifficulty(DIFFICULTY_PRESETS[currentDifficulty].label);
    traffic.setDifficulty(currentDifficulty);
}

function runCountdown(onComplete) {
    countdownDisplay.style.display = 'block';
    countdownDisplay.style.color = '';
    countdownDisplay.innerText = "3";
    audioManager.playBeep();

    setTimeout(() => {
        countdownDisplay.innerText = "2";
        audioManager.playBeep();
    }, 1000);

    setTimeout(() => {
        countdownDisplay.innerText = "1";
        audioManager.playBeep();
    }, 2000);

    setTimeout(() => {
        countdownDisplay.innerText = "GO!";
        countdownDisplay.style.color = "#00ffcc";
        audioManager.playGo();
        onComplete();

        setTimeout(() => {
            countdownDisplay.style.display = 'none';
        }, 1000);
    }, 3000);
}

function beginRace() {
    resetCarState();
    startScreen.style.display = 'none';
    crashScreen.style.display = 'none';
    finishScreen.style.display = 'none';
    isRacing = false;
    runCountdown(() => {
        isRacing = true;
        raceStartTime = performance.now();
    });
}

function triggerCrash() {
    if (isCrashed || isFinished) return;
    isCrashed = true;
    isRacing = false;
    audioManager.playCrash();
    crashLapEl.textContent = Math.min(currentLap, 3);
    crashScreen.style.display = 'flex';
}

function triggerFinish() {
    if (isFinished) return;
    isFinished = true;
    isRacing = false;
    audioManager.silenceEngine();
    const elapsedMs = performance.now() - raceStartTime;
    const totalSeconds = Math.floor(elapsedMs / 1000);
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    finishTimeEl.textContent = `Time: ${mins}:${secs.toString().padStart(2, '0')}`;
    finishScreen.style.display = 'flex';
}

// 10. Button Wiring
startBtn.addEventListener('click', beginRace);

restartBtn.addEventListener('click', () => {
    crashScreen.style.display = 'none';
    resetCarState();
    runCountdown(() => {
        isRacing = true;
        raceStartTime = performance.now();
    });
});

menuBtn.addEventListener('click', () => {
    crashScreen.style.display = 'none';
    resetCarState();
    startScreen.style.display = 'flex';
});

finishRestartBtn.addEventListener('click', () => {
    finishScreen.style.display = 'none';
    resetCarState();
    runCountdown(() => {
        isRacing = true;
        raceStartTime = performance.now();
    });
});

finishMenuBtn.addEventListener('click', () => {
    finishScreen.style.display = 'none';
    resetCarState();
    startScreen.style.display = 'flex';
});

// 11. The Main Animation Loop
function animate() {
    requestAnimationFrame(animate);

    const previousPosition = player.mesh.position.clone();

    // Handle Driving Controls (only while actively racing)
    if (isRacing) {
        if (keys.w) speed -= acceleration; // -Z is forward in Three.js
        if (keys.s) speed += acceleration;

        if (Math.abs(speed) > 0.001) {
            const direction = speed > 0 ? -1 : 1;
            if (keys.a) player.mesh.rotation.y += turnSpeed * direction;
            if (keys.d) player.mesh.rotation.y -= turnSpeed * direction;
        }
    }

    // Friction (applies always to slow down naturally)
    if (!keys.w && !keys.s) {
        if (speed > 0) speed = Math.max(0, speed - friction);
        if (speed < 0) speed = Math.min(0, speed + friction);
    }

    speed = Math.max(-maxSpeed, Math.min(maxSpeed, speed));

    if (isRacing) {
        // Move the car forward/backward
        player.mesh.translateZ(speed);

        // --- COLLISION DETECTION ---
        const carPos = player.mesh.position;
        const collisionRadiusSq = DIFFICULTY_PRESETS[currentDifficulty].collisionRadiusSq;

        // A. Tree Collisions (soft bounce, not a race-ending crash)
        for (let i = 0; i < treePositions.length; i++) {
            if (carPos.distanceToSquared(treePositions[i]) < 6) {
                speed = -speed * 0.5;
                player.mesh.position.copy(previousPosition);
                break;
            }
        }

        // B. AI Traffic Collisions — this ends the race
        for (let i = 0; i < traffic.aiCars.length; i++) {
            const aiCarPos = traffic.aiCars[i].mesh.position;
            if (carPos.distanceToSquared(aiCarPos) < collisionRadiusSq) {
                triggerCrash();
                break;
            }
        }
    }

    if (isRacing) {
        // --- SKID MARKS ---
        const isMovingFast = speed < -0.2;
        const isBraking = isMovingFast && keys.s;
        const isDrifting = isMovingFast && (keys.a || keys.d);

        if (isBraking || isDrifting) {
            player.wheels[2].getWorldPosition(leftWheelWorldPos);
            player.wheels[3].getWorldPosition(rightWheelWorldPos);
            skidManager.spawn(leftWheelWorldPos, player.mesh.rotation);
            skidManager.spawn(rightWheelWorldPos, player.mesh.rotation);
        }
    }
    skidManager.update();

    // Spin the wheels based on speed
    player.wheels.forEach(wheel => {
        wheel.rotation.x -= speed * 1.5;
    });

    if (isRacing) {
        // --- LAP CHECKPOINTS ---
        const px = player.mesh.position.x;
        const pz = player.mesh.position.z;

        if (checkpoint === 0 && pz < -40) {
            checkpoint = 1;
        } else if (checkpoint === 1 && px < 0) {
            checkpoint = 2;
        } else if (checkpoint === 2 && pz > 40) {
            checkpoint = 3;
        } else if (checkpoint === 3 && px > 40 && pz < 0) {
            checkpoint = 0;
            currentLap++;
            if (currentLap > 3) {
                triggerFinish();
            } else {
                ui.updateLap(currentLap);
            }
        }
    }

    // --- UPDATE SYSTEMS ---
    if (isRacing) traffic.update();
    chaseCam.update(player.mesh);
    ui.updateSpeed(isRacing ? speed : 0);
    if (isRacing) audioManager.updateEnginePitch(speed);

    renderer.render(scene, camera);
}

// Start loop (renders idle scene behind the start screen too)
animate();

// 12. Window Resize Handler
window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});

// Position player + camera at rest so the scene isn't empty behind the start menu
player.mesh.position.copy(STARTING_POSITION);