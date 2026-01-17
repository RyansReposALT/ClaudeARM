import * as THREE from 'three';

export class Ball {
    constructor(color, position) {
        this.geometry = new THREE.SphereGeometry(0.35, 32, 32);
        this.material = new THREE.MeshStandardMaterial({
            color: color,
            metalness: 0.4,
            roughness: 0.3,
        });
        this.mesh = new THREE.Mesh(this.geometry, this.material);
        this.mesh.castShadow = true;
        this.mesh.userData.isPickable = true;
        this.mesh.userData.inTarget = false;
        this.mesh.position.set(position.x, position.y, position.z);
        this.originalPos = position.clone();
    }

    getMesh() {
        return this.mesh;
    }

    getPosition() {
        return this.mesh.position;
    }

    setPosition(position) {
        this.mesh.position.copy(position);
    }

    isInTarget() {
        return this.mesh.userData.inTarget;
    }

    setInTarget(value, targetIndex = null) {
        this.mesh.userData.inTarget = value;
        if (targetIndex !== null) {
            this.mesh.userData.targetIndex = targetIndex;
        }
    }

    isVisible() {
        return this.mesh.visible;
    }

    setVisible(visible) {
        this.mesh.visible = visible;
    }

    reset() {
        this.mesh.position.copy(this.originalPos);
        this.mesh.userData.inTarget = false;
        this.mesh.visible = true;
        this.mesh.scale.set(1, 1, 1);
    }

    animate(time, index) {
        if (!this.isInTarget()) {
            this.mesh.rotation.y += 0.01;
            this.mesh.position.y = this.originalPos.y + Math.sin(time * 2 + index) * 0.03;
        }
    }

    disappear() {
        return new Promise((resolve) => {
            const disappearInterval = setInterval(() => {
                this.mesh.scale.multiplyScalar(0.9);
                if (this.mesh.scale.x < 0.1) {
                    clearInterval(disappearInterval);
                    this.mesh.visible = false;
                    this.mesh.position.y = -100;
                    resolve();
                }
            }, 30);
        });
    }
}
