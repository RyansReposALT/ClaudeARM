import * as THREE from 'three';
import { config } from '../config/config.js';

export class RobotArm {
    constructor() {
        this.group = new THREE.Group();
        this.createComponents();
        this.initializeState();
    }

    createComponents() {
        this.createBase();
        this.createLowerArm();
        this.createUpperArm();
        this.createGripper();
    }

    createBase() {
        // Base platform
        const basePlatformGeo = new THREE.CylinderGeometry(1.2, 1.4, 0.3, 32);
        const basePlatformMat = new THREE.MeshStandardMaterial({
            color: 0x666666,
            metalness: 0.7,
            roughness: 0.3
        });
        const basePlatform = new THREE.Mesh(basePlatformGeo, basePlatformMat);
        basePlatform.position.y = 0.15;
        basePlatform.castShadow = true;
        this.group.add(basePlatform);

        // Rotating base
        this.rotatingBase = new THREE.Group();
        this.group.add(this.rotatingBase);

        const baseGeometry = new THREE.CylinderGeometry(0.8, 1, 1, 32);
        const baseMaterial = new THREE.MeshStandardMaterial({
            color: 0xFF9966,
            metalness: 0.6,
            roughness: 0.4
        });
        this.base = new THREE.Mesh(baseGeometry, baseMaterial);
        this.base.position.y = 0.8;
        this.base.castShadow = true;
        this.rotatingBase.add(this.base);

        // Lower joint
        const jointGeometry = new THREE.SphereGeometry(0.5, 32, 32);
        const jointMaterial = new THREE.MeshStandardMaterial({
            color: 0x444444,
            metalness: 0.9,
            roughness: 0.2
        });
        this.lowerJoint = new THREE.Mesh(jointGeometry, jointMaterial);
        this.lowerJoint.position.y = 1.3;
        this.lowerJoint.castShadow = true;
        this.rotatingBase.add(this.lowerJoint);
    }

    createLowerArm() {
        this.lowerArmGroup = new THREE.Group();
        this.lowerArmGroup.position.copy(this.lowerJoint.position);
        this.rotatingBase.add(this.lowerArmGroup);

        const armSegmentGeo = new THREE.BoxGeometry(0.4, 2.5, 0.4);
        const armMaterial = new THREE.MeshStandardMaterial({
            color: 0xFFFFFF,
            metalness: 0.5,
            roughness: 0.3
        });

        this.lowerArm = new THREE.Mesh(armSegmentGeo, armMaterial);
        this.lowerArm.position.y = 1.25;
        this.lowerArm.castShadow = true;
        this.lowerArmGroup.add(this.lowerArm);

        // Add accent stripes
        const stripeGeo = new THREE.BoxGeometry(0.42, 0.15, 0.42);
        const stripeMat = new THREE.MeshStandardMaterial({
            color: 0xFF9966,
            metalness: 0.6,
            roughness: 0.4
        });
        for (let i = 0; i < 3; i++) {
            const stripe = new THREE.Mesh(stripeGeo, stripeMat);
            stripe.position.y = 0.5 + i * 0.8;
            this.lowerArmGroup.add(stripe);
        }

        // Upper joint
        const jointMaterial = new THREE.MeshStandardMaterial({
            color: 0x444444,
            metalness: 0.9,
            roughness: 0.2
        });
        const jointGeometry = new THREE.SphereGeometry(0.5, 32, 32);
        this.upperJoint = new THREE.Mesh(jointGeometry, jointMaterial);
        this.upperJoint.position.y = 2.5;
        this.lowerArmGroup.add(this.upperJoint);
    }

    createUpperArm() {
        this.upperArmGroup = new THREE.Group();
        this.upperArmGroup.position.set(0, 2.5, 0);
        this.lowerArmGroup.add(this.upperArmGroup);

        const upperArmGeo = new THREE.BoxGeometry(0.35, 2, 0.35);
        const armMaterial = new THREE.MeshStandardMaterial({
            color: 0xFFFFFF,
            metalness: 0.5,
            roughness: 0.3
        });
        this.upperArm = new THREE.Mesh(upperArmGeo, armMaterial);
        this.upperArm.position.y = 1;
        this.upperArm.castShadow = true;
        this.upperArmGroup.add(this.upperArm);

        // Stripes for upper arm
        const stripeGeo = new THREE.BoxGeometry(0.42, 0.15, 0.42);
        const stripeMat = new THREE.MeshStandardMaterial({
            color: 0xFF9966,
            metalness: 0.6,
            roughness: 0.4
        });
        for (let i = 0; i < 2; i++) {
            const stripe = new THREE.Mesh(stripeGeo, stripeMat);
            stripe.position.y = 0.4 + i * 0.8;
            this.upperArmGroup.add(stripe);
        }

        // Wrist joint
        const jointMaterial = new THREE.MeshStandardMaterial({
            color: 0x444444,
            metalness: 0.9,
            roughness: 0.2
        });
        this.wristJoint = new THREE.Mesh(
            new THREE.SphereGeometry(0.4, 32, 32),
            jointMaterial
        );
        this.wristJoint.position.y = 2;
        this.upperArmGroup.add(this.wristJoint);
    }

    createGripper() {
        const gripperBaseGeo = new THREE.CylinderGeometry(0.3, 0.35, 0.4, 32);
        const gripperMat = new THREE.MeshStandardMaterial({
            color: 0xFF8844,
            metalness: 0.7,
            roughness: 0.3
        });
        this.gripperBase = new THREE.Mesh(gripperBaseGeo, gripperMat);
        this.gripperBase.position.y = 2.2;
        this.gripperBase.castShadow = true;
        this.upperArmGroup.add(this.gripperBase);

        const fingerGeo = new THREE.BoxGeometry(0.12, 0.6, 0.15);
        const fingerMat = new THREE.MeshStandardMaterial({
            color: 0xFF9966,
            metalness: 0.7,
            roughness: 0.3
        });

        this.leftFinger = new THREE.Mesh(fingerGeo, fingerMat);
        this.leftFinger.position.set(-0.4, 2.1, 0);
        this.leftFinger.castShadow = true;
        this.upperArmGroup.add(this.leftFinger);

        this.rightFinger = new THREE.Mesh(fingerGeo, fingerMat);
        this.rightFinger.position.set(0.4, 2.1, 0);
        this.rightFinger.castShadow = true;
        this.upperArmGroup.add(this.rightFinger);
    }

    initializeState() {
        this.targetBaseRotation = 0;
        this.targetLowerRotation = 0;
        this.targetUpperRotation = 0;
        this.currentBaseRotation = 0;
        this.currentLowerRotation = 0;
        this.currentUpperRotation = 0;
        this.heldBall = null;
    }

    update() {
        const smoothing = config.robot.smoothingFactor;
        this.currentBaseRotation += (this.targetBaseRotation - this.currentBaseRotation) * smoothing;
        this.currentLowerRotation += (this.targetLowerRotation - this.currentLowerRotation) * smoothing;
        this.currentUpperRotation += (this.targetUpperRotation - this.currentUpperRotation) * smoothing;

        this.rotatingBase.rotation.y = this.currentBaseRotation;
        this.lowerArmGroup.rotation.z = this.currentLowerRotation;
        this.upperArmGroup.rotation.z = this.currentUpperRotation;

        if (this.heldBall) {
            const gripperWorldPos = new THREE.Vector3();
            this.gripperBase.getWorldPosition(gripperWorldPos);
            this.heldBall.position.copy(gripperWorldPos);
            this.heldBall.position.y -= 0.2;
        }
    }

    getGripperPosition() {
        const worldPos = new THREE.Vector3();
        this.gripperBase.getWorldPosition(worldPos);
        return worldPos;
    }

    pickUp(ball) {
        this.heldBall = ball;
        this.leftFinger.position.x = -0.25;
        this.rightFinger.position.x = 0.25;
    }

    drop() {
        const ball = this.heldBall;
        this.heldBall = null;
        this.leftFinger.position.x = -0.4;
        this.rightFinger.position.x = 0.4;
        return ball;
    }

    setTargetAngles(baseRotation, lowerRotation, upperRotation) {
        this.targetBaseRotation = baseRotation;
        this.targetLowerRotation = lowerRotation;
        this.targetUpperRotation = upperRotation;
    }

    getGroup() {
        return this.group;
    }

    getAngles() {
        return {
            base: this.currentBaseRotation,
            lower: this.currentLowerRotation,
            upper: this.currentUpperRotation
        };
    }
}
