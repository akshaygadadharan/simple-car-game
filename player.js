// player.js
import * as THREE from 'three';

// Builds the player's car: a low, wide sports-coupe silhouette (long hood,
// sloping fastback roofline, flared rear fenders) rendered from stacked/
// tapered primitives — an original design, not a copy of any real vehicle.
//
// Returns { mesh, wheels } — wheels[2] and wheels[3] are the rear wheels,
// read by main.js for skid marks.
export function createPlayer(bodyColor = 0xe8433d) {
    const car = new THREE.Group();

    const paintMat = new THREE.MeshStandardMaterial({ color: bodyColor, metalness: 0.6, roughness: 0.25 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x141518, metalness: 0.3, roughness: 0.4 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x0d1b22, metalness: 0.9, roughness: 0.1, transparent: true, opacity: 0.85 });
    const chromeMat = new THREE.MeshStandardMaterial({ color: 0xcfd2d6, metalness: 1, roughness: 0.15 });

    // --- Lower chassis / floor pan (wide + low) ---
    const chassisGeo = new THREE.BoxGeometry(1.9, 0.28, 4.0);
    const chassis = new THREE.Mesh(chassisGeo, darkMat);
    chassis.position.y = 0.32;
    chassis.castShadow = true;
    chassis.receiveShadow = true;
    car.add(chassis);

    // --- Main body shell: built from a tapered extrusion for a curved,
    // rounded-fender look instead of a flat box ---
    const bodyShape = new THREE.Shape();
    bodyShape.moveTo(-0.95, 0);
    bodyShape.lineTo(-0.95, 0.32);
    bodyShape.quadraticCurveTo(-1.0, 0.5, -0.75, 0.5);
    bodyShape.lineTo(0.75, 0.5);
    bodyShape.quadraticCurveTo(1.0, 0.5, 0.95, 0.32);
    bodyShape.lineTo(0.95, 0);
    bodyShape.lineTo(-0.95, 0);

    const extrudeSettings = { depth: 3.9, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.08, bevelSegments: 3, curveSegments: 8 };
    const bodyGeo = new THREE.ExtrudeGeometry(bodyShape, extrudeSettings);
    bodyGeo.translate(0, 0, -1.95);
    bodyGeo.rotateY(Math.PI); // extrude runs +Z, flip so nose faces +Z like rest of car
    const body = new THREE.Mesh(bodyGeo, paintMat);
    body.position.y = 0.42;
    body.castShadow = true;
    body.receiveShadow = true;
    car.add(body);

    // --- Sloping fastback roof / cabin (tapered, narrower at rear) ---
    const roofGeo = new THREE.CylinderGeometry(0.62, 0.68, 1.9, 4, 1, false);
    roofGeo.scale(1, 0.42, 1.05);
    const roof = new THREE.Mesh(roofGeo, paintMat);
    roof.rotation.y = Math.PI / 4;
    roof.position.set(0, 0.88, -0.25);
    roof.castShadow = true;
    car.add(roof);

    // Windshield (angled glass wedge, raked like a coupe)
    const windshieldGeo = new THREE.BoxGeometry(1.24, 0.55, 0.06);
    const windshield = new THREE.Mesh(windshieldGeo, glassMat);
    windshield.position.set(0, 0.85, 0.62);
    windshield.rotation.x = Math.PI / 2.6;
    car.add(windshield);

    // Rear window (steeper fastback rake)
    const rearWindowGeo = new THREE.BoxGeometry(1.15, 0.5, 0.06);
    const rearWindow = new THREE.Mesh(rearWindowGeo, glassMat);
    rearWindow.position.set(0, 0.82, -0.98);
    rearWindow.rotation.x = -Math.PI / 3.2;
    car.add(rearWindow);

    // Side windows
    [-0.635, 0.635].forEach(x => {
        const sideGlassGeo = new THREE.BoxGeometry(0.04, 0.32, 1.15);
        const sideGlass = new THREE.Mesh(sideGlassGeo, glassMat);
        sideGlass.position.set(x, 0.86, -0.22);
        car.add(sideGlass);
    });

    // --- Hood contour line (subtle raised strip for detail) ---
    const hoodLineGeo = new THREE.BoxGeometry(0.9, 0.03, 1.5);
    const hoodLine = new THREE.Mesh(hoodLineGeo, darkMat);
    hoodLine.position.set(0, 0.68, 1.1);
    car.add(hoodLine);

    // --- Front bumper / splitter ---
    const bumperGeo = new THREE.BoxGeometry(1.85, 0.22, 0.3);
    const frontBumper = new THREE.Mesh(bumperGeo, darkMat);
    frontBumper.position.set(0, 0.28, 1.95);
    frontBumper.castShadow = true;
    car.add(frontBumper);

    const splitterGeo = new THREE.BoxGeometry(1.95, 0.06, 0.18);
    const splitter = new THREE.Mesh(splitterGeo, chromeMat);
    splitter.position.set(0, 0.17, 2.05);
    car.add(splitter);

    // --- Rear bumper + ducktail spoiler (classic 911-style silhouette cue, generic execution) ---
    const rearBumperGeo = new THREE.BoxGeometry(1.85, 0.24, 0.28);
    const rearBumper = new THREE.Mesh(rearBumperGeo, darkMat);
    rearBumper.position.set(0, 0.3, -1.95);
    rearBumper.castShadow = true;
    car.add(rearBumper);

    const spoilerStemGeo = new THREE.BoxGeometry(1.3, 0.06, 0.35);
    const spoilerStem = new THREE.Mesh(spoilerStemGeo, darkMat);
    spoilerStem.position.set(0, 0.72, -1.9);
    car.add(spoilerStem);

    const spoilerWingGeo = new THREE.BoxGeometry(1.5, 0.05, 0.4);
    const spoilerWing = new THREE.Mesh(spoilerWingGeo, paintMat);
    spoilerWing.position.set(0, 0.86, -2.05);
    spoilerWing.castShadow = true;
    car.add(spoilerWing);

    // --- Fender flares (rounded bulges over each wheel) ---
    const flarePositions = [
        { x: -0.98, z: 1.15 }, { x: 0.98, z: 1.15 },
        { x: -1.0, z: -1.15 }, { x: 1.0, z: -1.15 }
    ];
    flarePositions.forEach(pos => {
        const flareGeo = new THREE.SphereGeometry(0.42, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2);
        const flare = new THREE.Mesh(flareGeo, paintMat);
        flare.scale.set(1, 0.7, 1.15);
        flare.position.set(pos.x, 0.42, pos.z);
        flare.castShadow = true;
        car.add(flare);
    });

    // --- Headlights (rounded, recessed) ---
    const headlightGeo = new THREE.SphereGeometry(0.16, 12, 10);
    const headlightMat = new THREE.MeshStandardMaterial({ color: 0xffffee, emissive: 0xffffee, emissiveIntensity: 1.0 });
    [-0.62, 0.62].forEach(x => {
        const hl = new THREE.Mesh(headlightGeo, headlightMat);
        hl.scale.set(1, 1, 0.5);
        hl.position.set(x, 0.46, 1.97);
        car.add(hl);
    });

    // --- Taillights (wide light bar style) ---
    const taillightGeo = new THREE.BoxGeometry(0.5, 0.12, 0.06);
    const taillightMat = new THREE.MeshStandardMaterial({ color: 0xff2222, emissive: 0xff0000, emissiveIntensity: 0.9 });
    [-0.62, 0.62].forEach(x => {
        const tl = new THREE.Mesh(taillightGeo, taillightMat);
        tl.position.set(x, 0.45, -2.06);
        car.add(tl);
    });

    // --- Side mirrors ---
    [-0.98, 0.98].forEach(x => {
        const mirrorGeo = new THREE.BoxGeometry(0.08, 0.1, 0.16);
        const mirror = new THREE.Mesh(mirrorGeo, darkMat);
        mirror.position.set(x, 0.82, 0.5);
        car.add(mirror);
    });

    // --- Wheels (with visible rim detail via a two-tone hub) ---
    const tireGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.32, 20);
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x0e0e0e, roughness: 0.85 });
    const rimGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.34, 6);
    const rimMat = new THREE.MeshStandardMaterial({ color: 0xd8d8d8, metalness: 0.9, roughness: 0.25 });

    const wheels = [];
    const wheelPositions = [
        { x: -0.98, z: 1.15 },  // front-left
        { x: 0.98, z: 1.15 },   // front-right
        { x: -1.0, z: -1.15 }, // rear-left
        { x: 1.0, z: -1.15 }   // rear-right
    ];

    wheelPositions.forEach(pos => {
        const wheelGroup = new THREE.Group();

        const tire = new THREE.Mesh(tireGeo, tireMat);
        tire.rotation.z = Math.PI / 2;
        tire.castShadow = true;
        wheelGroup.add(tire);

        const rim = new THREE.Mesh(rimGeo, rimMat);
        rim.rotation.z = Math.PI / 2;
        wheelGroup.add(rim);

        wheelGroup.position.set(pos.x, 0.42, pos.z);
        car.add(wheelGroup);
        wheels.push(wheelGroup);
    });

    return {
        mesh: car,
        wheels
    };
}