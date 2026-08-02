import * as THREE from 'three';

export function createScenery(scene) {
    const treePositions = [];

    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5a3d2b });
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x2f7d4f });

    function makeTree(x, z) {
        const tree = new THREE.Group();

        const trunk = new THREE.Mesh(
            new THREE.CylinderGeometry(0.25,0.32,2.2,8),
            trunkMat
        );
        trunk.position.y = 1.1;
        tree.add(trunk);

        const leaves = new THREE.Mesh(
            new THREE.ConeGeometry(1.4,3.2,8),
            leafMat
        );
        leaves.position.y = 3;
        tree.add(leaves);

        tree.position.set(x,0,z);
        scene.add(tree);

        treePositions.push(new THREE.Vector3(x,0,z));
    }

    for(let i=0;i<40;i++){
        const a=i/40*Math.PI*2;
        makeTree(Math.cos(a)*135,Math.sin(a)*100);
    }

    return treePositions;
}