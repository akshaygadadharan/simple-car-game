// world.js
import * as THREE from 'three';

// Builds the ground plane and sky/fog for the scene.
export function createWorld(scene) {
    // Sky
    scene.background = new THREE.Color(0x8fd0f2);
    scene.fog = new THREE.Fog(0x8fd0f2, 80, 260);

    // Ground
    const groundGeo = new THREE.PlaneGeometry(500, 500);
    const groundMat = new THREE.MeshStandardMaterial({ color: 0x4c8c3c, roughness: 1 });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    return { ground };
}