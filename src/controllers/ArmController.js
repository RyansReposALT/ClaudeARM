import { config } from '../config/config.js';

export class ArmController {
    constructor(robotArm) {
        this.robotArm = robotArm;
        this.armRotation = 0;
        this.armReach = 4;
        this.armHeight = -0.8;
        this.targetPosition = null;
        this.isMovingToTarget = false;
        this.actionAfterMove = null;
        this.completedAction = null;
        this.movementPhase = 'none';
        this.liftHeight = config.robot.liftHeight;
    }

    setTarget(position, action) {
        this.targetPosition = position.clone();
        this.isMovingToTarget = true;
        this.actionAfterMove = action;
        this.movementPhase = 'none';
    }

    clearTarget() {
        this.targetPosition = null;
        this.isMovingToTarget = false;
        this.actionAfterMove = null;
        this.movementPhase = 'none';
    }

    isMoving() {
        return this.isMovingToTarget;
    }

    getAction() {
        return this.actionAfterMove;
    }

    update() {
        if (this.targetPosition && this.isMovingToTarget) {
            const reached = this.updateAutoMovement();
            if (reached) {
                const action = this.completedAction;
                this.completedAction = null;
                return { reached: true, action: action };
            }
        }
        this.calculateIK();
        return { reached: false, action: null };
    }

    updateAutoMovement() {
        const dx = this.targetPosition.x;
        const dz = this.targetPosition.z;
        const targetAngle = Math.atan2(dx, dz);
        const targetDist = Math.sqrt(dx * dx + dz * dz);
        const targetHeightRelative = this.targetPosition.y - 1.3;

        let angleDiff = targetAngle - this.armRotation;
        while (angleDiff > Math.PI) angleDiff -= 2 * Math.PI;
        while (angleDiff < -Math.PI) angleDiff += 2 * Math.PI;

        if (this.movementPhase === 'none') {
            if (Math.abs(angleDiff) > Math.PI / 6) {
                this.movementPhase = 'lift';
            } else {
                this.movementPhase = 'lower';
            }
        }

        if (this.movementPhase === 'lift') {
            const targetLiftHeight = this.liftHeight - 1.3;
            this.armHeight += (targetLiftHeight - this.armHeight) * 0.1;
            this.armReach += (3.5 - this.armReach) * 0.1;

            if (Math.abs(this.armHeight - targetLiftHeight) < 0.1) {
                this.movementPhase = 'rotate';
            }
        } else if (this.movementPhase === 'rotate') {
            const targetLiftHeight = this.liftHeight - 1.3;
            this.armRotation += angleDiff * 0.15;
            this.armHeight += (targetLiftHeight - this.armHeight) * 0.1;
            this.armReach += (targetDist - this.armReach) * 0.1;

            if (Math.abs(angleDiff) < 0.1) {
                this.movementPhase = 'lower';
            }
        } else if (this.movementPhase === 'lower') {
            this.armRotation += angleDiff * 0.15;
            this.armReach += (targetDist - this.armReach) * 0.15;
            this.armHeight += (targetHeightRelative - this.armHeight) * 0.15;

            const gripperPos = this.robotArm.getGripperPosition();
            const distanceToTarget = Math.sqrt(
                (gripperPos.x - this.targetPosition.x) ** 2 +
                (gripperPos.y - this.targetPosition.y) ** 2 +
                (gripperPos.z - this.targetPosition.z) ** 2
            );

            if (distanceToTarget < 0.8) {
                // Save action before clearing
                const completedAction = this.actionAfterMove;
                this.clearTarget();
                this.completedAction = completedAction;
                return true; // Target reached
            }
        }

        return false;
    }

    calculateIK() {
        const targetHeight = this.armHeight;
        this.robotArm.targetBaseRotation = this.armRotation + Math.PI / 2;

        const horizontalDist = this.armReach;
        const clampedDist = Math.max(2, Math.min(7, horizontalDist));

        const lowerArmLength = config.robot.lowerArmLength;
        const upperArmLength = config.robot.upperArmLength;

        const baseToTarget = Math.sqrt(clampedDist * clampedDist + targetHeight * targetHeight);

        const cosLower = (lowerArmLength * lowerArmLength + baseToTarget * baseToTarget - upperArmLength * upperArmLength) /
                        (2 * lowerArmLength * baseToTarget);
        const angleLower = Math.acos(Math.max(-1, Math.min(1, cosLower)));
        const angleToTarget = Math.atan2(targetHeight, clampedDist);

        this.robotArm.targetLowerRotation = -(angleToTarget + angleLower - Math.PI / 2);

        const cosUpper = (lowerArmLength * lowerArmLength + upperArmLength * upperArmLength - baseToTarget * baseToTarget) /
                        (2 * lowerArmLength * upperArmLength);
        const angleUpper = Math.acos(Math.max(-1, Math.min(1, cosUpper)));

        this.robotArm.targetUpperRotation = (Math.PI - angleUpper);
    }

    manualRotate(delta) {
        this.armRotation += delta;
    }

    manualAdjustReach(delta) {
        this.armReach = Math.max(2, Math.min(6, this.armReach + delta));
    }

    reset() {
        this.armRotation = 0;
        this.armReach = 4;
        this.armHeight = -0.8;
        this.clearTarget();
    }
}
