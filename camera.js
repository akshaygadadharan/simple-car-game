// camera.js
import * as THREE from 'three';

// Smoothly follows the target car from behind and slightly above.
export class ChaseCamera {
    constructor(camera) {
        this.camera = camera;
        this.offset = new THREE.Vector3(0, 3.2, 7.5);
        this.lookOffset = new THREE.Vector3(0, 0.8, 0);
        this.currentPos = new THREE.Vector3();
        this.hasInitialized = false;
    }

    update(targetMesh) {
        const desiredPos = this.offset.clone();
        desiredPos.applyQuaternion(targetMesh.quaternion);
        desiredPos.add(targetMesh.position);

        if (!this.hasInitialized) {
            this.currentPos.copy(desiredPos);
            this.hasInitialized = true;
        } else {
            this.currentPos.lerp(desiredPos, 0.08);
        }

        this.camera.position.copy(this.currentPos);

        const lookAt = targetMesh.position.clone().add(this.lookOffset);
        this.camera.lookAt(lookAt);
    }

    reset() {
        this.hasInitialized = false;
    }
}