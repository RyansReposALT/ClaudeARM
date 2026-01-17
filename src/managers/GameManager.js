import * as THREE from 'three';
import { Ball } from '../entities/Ball.js';
import { Target } from '../entities/Target.js';
import { config } from '../config/config.js';

export class GameManager {
    constructor(scene) {
        this.scene = scene;
        this.balls = [];
        this.targets = [];
        this.score = 0;
        this.orbsCollected = 0;

        this.ballColors = [0xFF9966, 0xFFFFFF, 0xFF8844, 0xFFFFFF, 0xFF9966, 0xFFFFFF];

        this.createBalls();
        this.createTargets();
        this.spawnAll();
    }

    createBalls() {
        for (let i = 0; i < config.game.ballCount; i++) {
            const ball = new Ball(this.ballColors[i], new THREE.Vector3(0, 0.35, 0));
            this.balls.push(ball);
            this.scene.add(ball.getMesh());
        }
    }

    createTargets() {
        for (let i = 0; i < config.game.targetCount; i++) {
            const target = new Target(new THREE.Vector3(0, 0, 0));
            this.targets.push(target);
            this.scene.add(target.getGroup());
        }
    }

    spawnAll() {
        const occupiedPositions = [];

        // Spawn targets
        this.targets.forEach((target) => {
            const pos = this.generateValidPosition(
                occupiedPositions,
                2.5,
                config.game.targetRadius.min,
                config.game.targetRadius.max
            );
            target.setPosition(pos);
            target.setHasBall(false);
            occupiedPositions.push(pos);
        });

        // Spawn balls
        this.balls.forEach((ball) => {
            const pos = this.generateValidPosition(
                occupiedPositions,
                1.8,
                config.game.spawnRadius.min,
                config.game.spawnRadius.max
            );
            const newPos = new THREE.Vector3(pos.x, 0.35, pos.z);
            ball.setPosition(newPos);
            ball.originalPos = newPos.clone();
            ball.setInTarget(false);
            ball.setVisible(true);
            ball.getMesh().scale.set(1, 1, 1);
            occupiedPositions.push(pos);
        });
    }

    generateValidPosition(existingPositions, minDistance, minRadius, maxRadius, maxAttempts = 50) {
        for (let attempt = 0; attempt < maxAttempts; attempt++) {
            const angle = Math.random() * Math.PI * 2;
            const radius = minRadius + Math.random() * (maxRadius - minRadius);
            const newPos = {
                x: Math.cos(angle) * radius,
                z: Math.sin(angle) * radius
            };

            if (this.isPositionValid(newPos, existingPositions, minDistance)) {
                return newPos;
            }
        }

        const angle = Math.random() * Math.PI * 2;
        const radius = (minRadius + maxRadius) / 2;
        return {
            x: Math.cos(angle) * radius,
            z: Math.sin(angle) * radius
        };
    }

    isPositionValid(newPos, existingPositions, minDistance) {
        for (const pos of existingPositions) {
            const dx = newPos.x - pos.x;
            const dz = newPos.z - pos.z;
            const distance = Math.sqrt(dx * dx + dz * dz);
            if (distance < minDistance) {
                return false;
            }
        }
        return true;
    }

    checkBallInTarget(ball) {
        for (const target of this.targets) {
            if (target.contains(ball.getPosition())) {
                return target;
            }
        }
        return null;
    }

    async scoreBall(ball, target) {
        const targetIndex = this.targets.indexOf(target);
        ball.setInTarget(true, targetIndex);
        this.score++;
        this.orbsCollected++;

        target.flashSuccess();
        await ball.disappear();

        return this.score;
    }

    checkAllCollected() {
        return this.balls.every(ball => ball.isInTarget());
    }

    reset() {
        this.score = 0;
        this.orbsCollected = 0;
        this.spawnAll();
    }

    resetOrbsCollected() {
        this.orbsCollected = 0;
    }

    getBalls() {
        return this.balls;
    }

    getTargets() {
        return this.targets;
    }

    getScore() {
        return this.score;
    }

    getOrbsCollected() {
        return this.orbsCollected;
    }

    update(time) {
        this.balls.forEach((ball, index) => {
            ball.animate(time, index);
        });
    }

    getSceneData(armState) {
        const ballPositions = this.balls
            .filter(b => b.isVisible() && !b.isInTarget())
            .map((ball, i) => {
                const pos = ball.getPosition();
                return {
                    id: this.balls.indexOf(ball),
                    x: pos.x.toFixed(2),
                    y: pos.y.toFixed(2),
                    z: pos.z.toFixed(2),
                    distance: Math.sqrt(pos.x ** 2 + pos.z ** 2).toFixed(2)
                };
            });

        const targetPositions = this.targets.map((target, i) => {
            const pos = target.getPosition();
            return {
                id: i,
                x: pos.x.toFixed(2),
                z: pos.z.toFixed(2),
                distance: Math.sqrt(pos.x ** 2 + pos.z ** 2).toFixed(2)
            };
        });

        return { balls: ballPositions, targets: targetPositions, arm: armState };
    }
}
