import * as THREE from 'three';

export class Target {
    constructor(position) {
        this.group = new THREE.Group();
        this.createTarget();
        this.group.position.set(position.x, 0, position.z);
        this.hasBall = false;
    }

    createTarget() {
        // Base platform
        const platformGeo = new THREE.BoxGeometry(1.5, 0.2, 1.5);
        const platformMat = new THREE.MeshStandardMaterial({
            color: 0xff8844,
            metalness: 0.5,
            roughness: 0.4,
        });
        this.platform = new THREE.Mesh(platformGeo, platformMat);
        this.platform.position.y = 0.1;
        this.platform.receiveShadow = true;
        this.platform.castShadow = true;
        this.group.add(this.platform);

        // Corner posts
        const postGeo = new THREE.CylinderGeometry(0.05, 0.05, 1, 16);
        const postMat = new THREE.MeshStandardMaterial({
            color: 0xffffff,
            metalness: 0.7,
            roughness: 0.3,
        });
        for (let j = 0; j < 4; j++) {
            const post = new THREE.Mesh(postGeo, postMat);
            const angle = (j / 4) * Math.PI * 2 + Math.PI / 4;
            post.position.set(Math.cos(angle) * 0.9, 0.6, Math.sin(angle) * 0.9);
            post.castShadow = true;
            this.group.add(post);
        }

        this.group.userData.isTarget = true;
        this.group.userData.hasBall = false;
        this.group.userData.platform = this.platform;
    }

    getGroup() {
        return this.group;
    }

    getPosition() {
        return this.group.position;
    }

    setPosition(position) {
        this.group.position.set(position.x, 0, position.z);
    }

    getPlatform() {
        return this.platform;
    }

    setHasBall(value) {
        this.hasBall = value;
        this.group.userData.hasBall = value;
    }

    flashSuccess() {
        this.platform.material.emissive = new THREE.Color(0xFFFF00);
        this.platform.material.emissiveIntensity = 0.5;
        setTimeout(() => {
            this.platform.material.emissive = new THREE.Color(0x000000);
            this.platform.material.emissiveIntensity = 0;
        }, 500);
    }

    contains(position, radius = 1.2) {
        const dx = position.x - this.group.position.x;
        const dz = position.z - this.group.position.z;
        const distance = Math.sqrt(dx * dx + dz * dz);
        return distance < radius;
    }
}
