// track.js
import * as THREE from 'three';

// Builds an oval track shaped to match the checkpoint logic in main.js:
// straight at x~90 (start line), turn at z<-40, back straight at x<0,
// turn at z>40, front straight at x>40.
export function createTrack(scene) {
    const trackGroup = new THREE.Group();

    const asphaltMat = new THREE.MeshStandardMaterial({ color: 0x2b2b2f, roughness: 0.9 });
    const lineMat = new THREE.MeshStandardMaterial({ color: 0xe8e6e1, roughness: 0.7 });
    const kerbRedMat = new THREE.MeshStandardMaterial({ color: 0xcc3b34, roughness: 0.6 });
    const kerbWhiteMat = new THREE.MeshStandardMaterial({ color: 0xe8e6e1, roughness: 0.6 });

    // Use a Shape with a hole to make a ring-shaped (oval) track.
    const outerShape = new THREE.Shape();
    const outerRX = 110;
    const outerRZ = 60;
    outerShape.absellipse(0, 0, outerRX, outerRZ, 0, Math.PI * 2, false, 0);

    const innerPath = new THREE.Path();
    const innerRX = 70;
    const innerRZ = 20;
    innerPath.absellipse(0, 0, innerRX, innerRZ, 0, Math.PI * 2, false, 0);
    outerShape.holes.push(innerPath);

    const trackGeo = new THREE.ShapeGeometry(outerShape, 128);
    trackGeo.rotateX(-Math.PI / 2);
    const trackMesh = new THREE.Mesh(trackGeo, asphaltMat);
    trackMesh.position.y = 0.01;
    trackMesh.receiveShadow = true;
    trackGroup.add(trackMesh);

    // --- Start / finish line (checkered strip across the x~90 straight) ---
    const finishLineGroup = new THREE.Group();
    const stripeCount = 10;
    const stripeWidth = 2.0;
    for (let i = 0; i < stripeCount; i++) {
        const isWhite = i % 2 === 0;
        const stripeGeo = new THREE.PlaneGeometry(1.2, stripeWidth);
        const stripe = new THREE.Mesh(stripeGeo, isWhite ? lineMat : new THREE.MeshStandardMaterial({ color: 0x1a1a1a }));
        stripe.rotation.x = -Math.PI / 2;
        stripe.position.set(90, 0.02, -20 + i * stripeWidth - stripeWidth / 2);
        finishLineGroup.add(stripe);
    }
    trackGroup.add(finishLineGroup);

    // --- Lane divider dashes along the centerline of the track ring ---
    const midRX = (outerRX + innerRX) / 2;
    const midRZ = (outerRZ + innerRZ) / 2;
    const dashCount = 90;
    for (let i = 0; i < dashCount; i++) {
        if (i % 2 !== 0) continue; // skip every other for a dashed look
        const angle = (i / dashCount) * Math.PI * 2;
        const x = Math.cos(angle) * midRX;
        const z = Math.sin(angle) * midRZ;
        const dashGeo = new THREE.PlaneGeometry(2, 0.4);
        const dash = new THREE.Mesh(dashGeo, lineMat);
        dash.rotation.x = -Math.PI / 2;
        dash.rotation.z = -angle;
        dash.position.set(x, 0.015, z);
        trackGroup.add(dash);
    }

    // --- Kerbs along inner and outer edges (red/white alternating blocks) ---
    function buildKerb(rx, rz, outward) {
        const kerbSegments = 60;
        for (let i = 0; i < kerbSegments; i++) {
            const angle = (i / kerbSegments) * Math.PI * 2;
            const nextAngle = ((i + 1) / kerbSegments) * Math.PI * 2;
            const x = Math.cos(angle) * rx;
            const z = Math.sin(angle) * rz;
            const mat = i % 2 === 0 ? kerbRedMat : kerbWhiteMat;
            const kerbGeo = new THREE.BoxGeometry(2.2, 0.08, 1.4);
            const kerb = new THREE.Mesh(kerbGeo, mat);
            const midAngle = (angle + nextAngle) / 2;
            kerb.rotation.y = -midAngle;
            kerb.position.set(x, 0.03, z);
            kerb.receiveShadow = true;
            trackGroup.add(kerb);
        }
    }
    buildKerb(outerRX - 3, outerRZ - 3, true);
    buildKerb(innerRX + 3, innerRZ + 3, false);

    scene.add(trackGroup);

    return {
        group: trackGroup,
        outerRX, outerRZ, innerRX, innerRZ
    };
}