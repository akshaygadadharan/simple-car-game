// traffic.js
import * as THREE from 'three';

// Difficulty presets control how much traffic there is and how fast it moves.
// collisionRadiusSq is the squared-distance threshold for a crash: a LARGER
// value means a hit registers from farther away (stricter/easier to trigger).
export const DIFFICULTY_PRESETS = {
    easy: {
        carCount: 4,
        speed: 0.09,
        collisionRadiusSq: 6,
        label: 'Easy'
    },
    medium: {
        carCount: 7,
        speed: 0.14,
        collisionRadiusSq: 8,
        label: 'Medium'
    },
    hard: {
        carCount: 11,
        speed: 0.2,
        collisionRadiusSq: 11,
        label: 'Hard'
    }
};

// AI cars drive around the same oval centerline as the track, at staggered
// starting angles, each in its own lane offset so they don't stack.
export class TrafficManager {
    constructor(scene, difficulty = 'medium') {
        this.scene = scene;
        this.aiCars = [];
        this.group = new THREE.Group();
        scene.add(this.group);
        this.setDifficulty(difficulty);
    }

    setDifficulty(difficulty) {
        this.difficulty = difficulty;
        this.preset = DIFFICULTY_PRESETS[difficulty] || DIFFICULTY_PRESETS.medium;
        this.rebuild();
    }

    rebuild() {
        // Clear existing
        this.aiCars.forEach(car => this.group.remove(car.mesh));
        this.aiCars = [];

        const bodyColors = [0x2d6ee0, 0xf2b134, 0x8a8f98, 0x3ddc84, 0xc45de0, 0xff8c42];
        const midRX = 90;
        const midRZ = 40;

        for (let i = 0; i < this.preset.carCount; i++) {
            const carGroup = this._buildSimpleCar(bodyColors[i % bodyColors.length]);
            const angle = (i / this.preset.carCount) * Math.PI * 2;
            const laneOffset = (i % 2 === 0) ? -4 : 4;

            this.group.add(carGroup);
            this.aiCars.push({
                mesh: carGroup,
                angle,
                laneOffset,
                rx: midRX + laneOffset,
                rz: midRZ + laneOffset * 0.45,
                speed: this.preset.speed * (0.9 + Math.random() * 0.2)
            });

            this._positionOnOval(this.aiCars[i]);
        }
    }

    // Simple low-poly AI car (kept lighter-weight than the player model since
    // there can be many on screen at once)
    _buildSimpleCar(color) {
        const group = new THREE.Group();
        const bodyMat = new THREE.MeshStandardMaterial({ color, metalness: 0.4, roughness: 0.45 });
        const darkMat = new THREE.MeshStandardMaterial({ color: 0x161616, roughness: 0.7 });

        const bodyGeo = new THREE.BoxGeometry(1.7, 0.55, 3.4);
        const body = new THREE.Mesh(bodyGeo, bodyMat);
        body.position.y = 0.5;
        body.castShadow = true;
        group.add(body);

        const cabinGeo = new THREE.BoxGeometry(1.2, 0.4, 1.5);
        const cabin = new THREE.Mesh(cabinGeo, darkMat);
        cabin.position.set(0, 0.95, -0.15);
        cabin.castShadow = true;
        group.add(cabin);

        const wheelGeo = new THREE.CylinderGeometry(0.38, 0.38, 0.28, 12);
        const wheelMat = new THREE.MeshStandardMaterial({ color: 0x0e0e0e, roughness: 0.85 });
        const wheelPositions = [
            { x: -0.88, z: 1.05 }, { x: 0.88, z: 1.05 },
            { x: -0.88, z: -1.05 }, { x: 0.88, z: -1.05 }
        ];
        wheelPositions.forEach(pos => {
            const wheel = new THREE.Mesh(wheelGeo, wheelMat);
            wheel.rotation.z = Math.PI / 2;
            wheel.position.set(pos.x, 0.4, pos.z);
            wheel.castShadow = true;
            group.add(wheel);
        });

        return group;
    }

    _positionOnOval(car) {
        const x = Math.cos(car.angle) * car.rx;
        const z = Math.sin(car.angle) * car.rz;
        car.mesh.position.set(x, 0, z);

        // Face along the direction of travel (tangent to the ellipse)
        const tangentAngle = car.angle + Math.PI / 2;
        const dx = -Math.sin(car.angle) * car.rx;
        const dz = Math.cos(car.angle) * car.rz;
        car.mesh.rotation.y = Math.atan2(dx, dz);
    }

    update() {
        this.aiCars.forEach(car => {
            car.angle += car.speed / ((car.rx + car.rz) / 2);
            this._positionOnOval(car);
        });
    }

    reset() {
        this.rebuild();
    }
}