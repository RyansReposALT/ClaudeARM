import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';

// Scene setup
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0a0e1a);
scene.fog = null;

const camera = new THREE.PerspectiveCamera(
    75,
    window.innerWidth / window.innerHeight,
    0.1,
    1000
);
// Position camera more centered and slightly angled for better view
camera.position.set(5, 8, 12);
camera.lookAt(0, 2, 0);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.2;
document.getElementById('canvas-container').appendChild(renderer.domElement);

// Orbit Controls for camera rotation
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.05;
controls.minDistance = 5;
controls.maxDistance = 20;
controls.maxPolarAngle = Math.PI / 2; // Prevent going below ground
controls.target.set(0, 2, 0); // Look at slightly lower point for better framing

// Post-processing for bloom effect
const composer = new EffectComposer(renderer);
const renderPass = new RenderPass(scene, camera);
composer.addPass(renderPass);

const bloomPass = new UnrealBloomPass(
    new THREE.Vector2(window.innerWidth, window.innerHeight),
    1.5, // strength
    0.4, // radius
    0.85 // threshold
);
composer.addPass(bloomPass);

// Lighting
const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
scene.add(ambientLight);

const mainLight = new THREE.DirectionalLight(0xffffff, 1.2);
mainLight.position.set(10, 15, 10);
mainLight.castShadow = true;
mainLight.shadow.camera.left = -15;
mainLight.shadow.camera.right = 15;
mainLight.shadow.camera.top = 15;
mainLight.shadow.camera.bottom = -15;
mainLight.shadow.mapSize.width = 2048;
mainLight.shadow.mapSize.height = 2048;
scene.add(mainLight);

// Accent light for depth
const accentLight = new THREE.PointLight(0xFF9966, 0.5, 30);
accentLight.position.set(0, 10, 0);
scene.add(accentLight);

// Ground
const groundGeometry = new THREE.PlaneGeometry(30, 30);
const groundMaterial = new THREE.MeshStandardMaterial({
    color: 0xf0f0f0,
    roughness: 0.8,
    metalness: 0.1
});
const ground = new THREE.Mesh(groundGeometry, groundMaterial);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

// Grid lines
const gridHelper = new THREE.GridHelper(30, 30, 0x999999, 0xcccccc);
gridHelper.position.y = 0.01;
scene.add(gridHelper);

// Robot Arm Class with better kinematics
class RobotArm {
    constructor() {
        this.group = new THREE.Group();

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

        // Lower arm pivot group
        this.lowerArmGroup = new THREE.Group();
        this.lowerArmGroup.position.copy(this.lowerJoint.position);
        this.rotatingBase.add(this.lowerArmGroup);

        // Lower arm segments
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

        // Add orange accent stripes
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
        this.upperJoint = new THREE.Mesh(jointGeometry, jointMaterial);
        this.upperJoint.position.y = 2.5;
        this.lowerArmGroup.add(this.upperJoint);

        // Upper arm pivot group
        this.upperArmGroup = new THREE.Group();
        this.upperArmGroup.position.set(0, 2.5, 0);
        this.lowerArmGroup.add(this.upperArmGroup);

        // Upper arm
        const upperArmGeo = new THREE.BoxGeometry(0.35, 2, 0.35);
        this.upperArm = new THREE.Mesh(upperArmGeo, armMaterial);
        this.upperArm.position.y = 1;
        this.upperArm.castShadow = true;
        this.upperArmGroup.add(this.upperArm);

        // Stripes for upper arm
        for (let i = 0; i < 2; i++) {
            const stripe = new THREE.Mesh(stripeGeo.clone(), stripeMat);
            stripe.position.y = 0.4 + i * 0.8;
            this.upperArmGroup.add(stripe);
        }

        // Wrist joint
        this.wristJoint = new THREE.Mesh(
            new THREE.SphereGeometry(0.4, 32, 32),
            jointMaterial
        );
        this.wristJoint.position.y = 2;
        this.upperArmGroup.add(this.wristJoint);

        // Gripper base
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

        // Gripper fingers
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

        // Target angles
        this.targetBaseRotation = 0;
        this.targetLowerRotation = 0;
        this.targetUpperRotation = 0;
        this.currentBaseRotation = 0;
        this.currentLowerRotation = 0;
        this.currentUpperRotation = 0;

        this.heldBall = null;
    }

    update() {
        // Smooth interpolation - increased for smoother movement
        const smoothing = 0.08;
        this.currentBaseRotation += (this.targetBaseRotation - this.currentBaseRotation) * smoothing;
        this.currentLowerRotation += (this.targetLowerRotation - this.currentLowerRotation) * smoothing;
        this.currentUpperRotation += (this.targetUpperRotation - this.currentUpperRotation) * smoothing;

        this.rotatingBase.rotation.y = this.currentBaseRotation;
        this.lowerArmGroup.rotation.z = this.currentLowerRotation;
        this.upperArmGroup.rotation.z = this.currentUpperRotation;

        // Update held ball position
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
}

// Create robot arm
const robotArm = new RobotArm();
scene.add(robotArm.group);

// Create balls with orange/white theme
const balls = [];
const ballGeometry = new THREE.SphereGeometry(0.35, 32, 32);

const ballColors = [0xFF9966, 0xFFFFFF, 0xFF8844, 0xFFFFFF, 0xFF9966, 0xFFFFFF];


for (let i = 0; i < 6; i++) {
    const ballMaterial = new THREE.MeshStandardMaterial({
        color: ballColors[i],
        metalness: 0.4,
        roughness: 0.3,
    });

    const ball = new THREE.Mesh(ballGeometry, ballMaterial);
    ball.castShadow = true;
    ball.userData.isPickable = true;
    ball.userData.inTarget = false;
    ball.userData.originalPos = new THREE.Vector3();
    scene.add(ball);
    balls.push(ball);
}

// Create target zones with orange/white theme
const targets = [];

for (let i = 0; i < 3; i++) {
    const targetGroup = new THREE.Group();
    scene.add(targetGroup);

    // Base platform
    const platformGeo = new THREE.BoxGeometry(1.5, 0.2, 1.5);
    const platformMat = new THREE.MeshStandardMaterial({
        color: 0xff8844,
        metalness: 0.5,
        roughness: 0.4,
    });
    const platform = new THREE.Mesh(platformGeo, platformMat);
    platform.position.y = 0.1;
    platform.receiveShadow = true;
    platform.castShadow = true;
    targetGroup.add(platform);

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
        targetGroup.add(post);
    }

    targetGroup.userData.isTarget = true;
    targetGroup.userData.hasBall = false;
    targetGroup.userData.platform = platform;
    targets.push(targetGroup);
}


// Score and UI
let score = 0;
let orbsCollected = 0;
const scoreDisplay = document.getElementById('score-value');
const orbsDisplay = document.getElementById('orbs-collected');
const terminal = document.getElementById('terminal');

function updateScore(points) {
    score += points;
    orbsCollected++;
    scoreDisplay.textContent = score;
    orbsDisplay.textContent = orbsCollected;

    addTerminalLine(`Orb collected! Score: ${score}`);
}

function addTerminalLine(text) {
    const line = document.createElement('div');
    line.className = 'terminal-line';
    line.innerHTML = `<span class="terminal-prompt">>>></span> ${text}`;
    terminal.appendChild(line);
    terminal.scrollTop = terminal.scrollHeight;

    if (terminal.children.length > 20) {
        terminal.removeChild(terminal.children[0]);
    }
}

// Clock update
function updateClock() {
    const now = new Date();
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    const seconds = String(now.getSeconds()).padStart(2, '0');
    document.getElementById('time-display').textContent = `${hours}:${minutes}:${seconds}`;
}
setInterval(updateClock, 1000);
updateClock();

// Velocity chart
const velocityCanvas = document.getElementById('velocity-canvas');
const velocityCtx = velocityCanvas.getContext('2d');
velocityCanvas.width = velocityCanvas.offsetWidth;
velocityCanvas.height = velocityCanvas.offsetHeight;

const velocityData = new Array(100).fill(0);
let lastGripperPos = new THREE.Vector3();

function updateVelocityChart(currentSpeed) {
    velocityData.push(currentSpeed);
    if (velocityData.length > 100) velocityData.shift();

    velocityCtx.clearRect(0, 0, velocityCanvas.width, velocityCanvas.height);
    velocityCtx.strokeStyle = '#667eea';
    velocityCtx.lineWidth = 2;
    velocityCtx.beginPath();

    const step = velocityCanvas.width / velocityData.length;
    velocityData.forEach((value, i) => {
        const x = i * step;
        const y = velocityCanvas.height - (value * 10);
        if (i === 0) {
            velocityCtx.moveTo(x, y);
        } else {
            velocityCtx.lineTo(x, y);
        }
    });
    velocityCtx.stroke();

    document.getElementById('speed-value').textContent = currentSpeed.toFixed(2);
}

// Keyboard control system
const keys = {
    ArrowLeft: false,
    ArrowRight: false,
    ArrowUp: false,
    ArrowDown: false,
    Space: false
};

window.addEventListener('keydown', (event) => {
    if (event.code in keys) {
        event.preventDefault();
        keys[event.code] = true;
    }
});

window.addEventListener('keyup', (event) => {
    if (event.code in keys) {
        event.preventDefault();
        keys[event.code] = false;
    }
});

// Arm control variables
let armRotation = 0;
let armReach = 4;
let armHeight = -0.8; // Relative to lower joint at 1.3 (1.3 - 0.8 = 0.5 world height)

function updateArmWithKeys() {
    // Check if we're auto-moving to a clicked position
    if (targetPosition && isMovingToTarget) {
        // Calculate angle and distance to target
        const dx = targetPosition.x;
        const dz = targetPosition.z;
        const targetAngle = Math.atan2(dx, dz);
        const targetDist = Math.sqrt(dx * dx + dz * dz);
        // Convert world height to relative height (lower joint is at 1.3)
        const targetHeightRelative = targetPosition.y - 1.3;

        // Calculate angular difference to see if we need to rotate significantly
        let angleDiff = targetAngle - armRotation;
        // Normalize angle difference to -π to π
        while (angleDiff > Math.PI) angleDiff -= 2 * Math.PI;
        while (angleDiff < -Math.PI) angleDiff += 2 * Math.PI;

        // Multi-phase movement system
        if (movementPhase === 'none') {
            // Decide if we need to lift first (large rotation required)
            if (Math.abs(angleDiff) > Math.PI / 6) { // More than 30 degrees
                movementPhase = 'lift';
                addTerminalLine('Lifting arm for rotation...');
            } else {
                movementPhase = 'lower'; // Skip lift if rotation is small
            }
        }

        if (movementPhase === 'lift') {
            // Phase 1: Lift the arm up
            const targetLiftHeight = liftHeight - 1.3; // Convert to relative
            armHeight += (targetLiftHeight - armHeight) * 0.1;
            armReach += (3.5 - armReach) * 0.1; // Pull in slightly

            // Check if lifted enough
            if (Math.abs(armHeight - targetLiftHeight) < 0.1) {
                movementPhase = 'rotate';
                addTerminalLine('Rotating arm...');
            }
        } else if (movementPhase === 'rotate') {
            // Phase 2: Rotate to target angle while maintaining height
            const targetLiftHeight = liftHeight - 1.3;
            armRotation += angleDiff * 0.15;
            armHeight += (targetLiftHeight - armHeight) * 0.1;
            armReach += (targetDist - armReach) * 0.1;

            // Check if rotated enough
            if (Math.abs(angleDiff) < 0.1) {
                movementPhase = 'lower';
                addTerminalLine('Lowering to target...');
            }
        } else if (movementPhase === 'lower') {
            // Phase 3: Lower to final target position
            armRotation += angleDiff * 0.15;
            armReach += (targetDist - armReach) * 0.15;
            armHeight += (targetHeightRelative - armHeight) * 0.15;

            // Get current gripper position to check if we're at target
            const gripperPos = robotArm.getGripperPosition();
            const distanceToTarget = Math.sqrt(
                (gripperPos.x - targetPosition.x) ** 2 +
                (gripperPos.y - targetPosition.y) ** 2 +
                (gripperPos.z - targetPosition.z) ** 2
            );

            if (distanceToTarget < 0.8) {
                // We've reached the target
                isMovingToTarget = false;
                movementPhase = 'none';
                targetIndicator.visible = false;

                if (actionAfterMove === 'pickup') {
                    setTimeout(() => handlePickDrop(), 200);
                    addTerminalLine('Picking up ball...');
                } else if (actionAfterMove === 'drop') {
                    setTimeout(() => handlePickDrop(), 200);
                    addTerminalLine('Dropping ball...');
                }

                targetPosition = null;
                actionAfterMove = null;
            }
        }
    } else {
        // Manual keyboard control
        if (keys.ArrowLeft) {
            armRotation += Math.PI / 180;
        }
        if (keys.ArrowRight) {
            armRotation -= Math.PI / 180;
        }

        if (keys.ArrowUp) {
            armReach = Math.min(6, armReach + 0.02);
        }
        if (keys.ArrowDown) {
            armReach = Math.max(2, armReach - 0.02);
        }
    }

    // Calculate IK for current position
    // armHeight is already relative to the lower joint at 1.3
    const targetHeight = armHeight;
    // Add π/2 because Three.js Y rotation has different zero point than atan2
    robotArm.targetBaseRotation = armRotation + Math.PI / 2;

    const horizontalDist = armReach;
    const clampedDist = Math.max(2, Math.min(7, horizontalDist));

    // Simple 2-link IK
    // Lower arm: pivot at lower joint to upper joint = 2.5 units
    // Upper arm: pivot at upper joint to gripper = 2.2 units
    const lowerArmLength = 2.5;
    const upperArmLength = 2.2;

    const baseToTarget = Math.sqrt(clampedDist * clampedDist + targetHeight * targetHeight);

    // Law of cosines for angles
    const cosLower = (lowerArmLength * lowerArmLength + baseToTarget * baseToTarget - upperArmLength * upperArmLength) / (2 * lowerArmLength * baseToTarget);
    const angleLower = Math.acos(Math.max(-1, Math.min(1, cosLower)));
    const angleToTarget = Math.atan2(targetHeight, clampedDist);

    robotArm.targetLowerRotation = -(angleToTarget + angleLower - Math.PI / 2);

    const cosUpper = (lowerArmLength * lowerArmLength + upperArmLength * upperArmLength - baseToTarget * baseToTarget) / (2 * lowerArmLength * upperArmLength);
    const angleUpper = Math.acos(Math.max(-1, Math.min(1, cosUpper)));

    // Upper arm bends relative to lower arm
    // angleUpper is the angle between the segments, we want rotation from straight
    robotArm.targetUpperRotation = (Math.PI - angleUpper);
}

// Click-to-pick system
const raycaster = new THREE.Raycaster();
const mouse = new THREE.Vector2();
let targetPosition = null;
let isMovingToTarget = false;
let actionAfterMove = null; // 'pickup' or 'drop'
let movementPhase = 'none'; // 'lift', 'rotate', 'lower', 'none'
let liftHeight = 2.0; // Height to lift to during rotation

// Target indicator
const targetIndicatorGeometry = new THREE.CylinderGeometry(0.3, 0.3, 0.1, 32);
const targetIndicatorMaterial = new THREE.MeshBasicMaterial({
    color: 0x00ff00,
    transparent: true,
    opacity: 0.6
});
const targetIndicator = new THREE.Mesh(targetIndicatorGeometry, targetIndicatorMaterial);
targetIndicator.rotation.x = Math.PI / 2;
targetIndicator.visible = false;
scene.add(targetIndicator);

// Track hovered objects for visual feedback
let hoveredObject = null;

// Update mouse position and check for hoverable objects
renderer.domElement.addEventListener('mousemove', (event) => {
    const rect = renderer.domElement.getBoundingClientRect();
    mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

    raycaster.setFromCamera(mouse, camera);

    // Reset previous hover
    if (hoveredObject) {
        hoveredObject.scale.set(1, 1, 1);
        hoveredObject = null;
        renderer.domElement.style.cursor = 'default';
    }

    if (!robotArm.heldBall) {
        // Check for hovering over balls
        const ballIntersects = raycaster.intersectObjects(balls.filter(b => b.visible && !b.userData.inTarget));
        if (ballIntersects.length > 0) {
            hoveredObject = ballIntersects[0].object;
            hoveredObject.scale.set(1.2, 1.2, 1.2);
            renderer.domElement.style.cursor = 'pointer';
        }
    } else {
        // Check for hovering over targets
        const targetObjects = targets.map(t => t.userData.platform);
        const targetIntersects = raycaster.intersectObjects(targetObjects);
        if (targetIntersects.length > 0) {
            hoveredObject = targetIntersects[0].object;
            hoveredObject.scale.set(1.1, 1.5, 1.1);
            renderer.domElement.style.cursor = 'pointer';
        }
    }
});

// Handle clicks
renderer.domElement.addEventListener('click', (event) => {
    const rect = renderer.domElement.getBoundingClientRect();
    mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

    raycaster.setFromCamera(mouse, camera);

    if (!robotArm.heldBall) {
        // Try to click on a ball
        const ballIntersects = raycaster.intersectObjects(balls.filter(b => b.visible && !b.userData.inTarget));

        if (ballIntersects.length > 0) {
            const clickedBall = ballIntersects[0].object;
            addTerminalLine(`Moving to pick up ball at (${clickedBall.position.x.toFixed(1)}, ${clickedBall.position.z.toFixed(1)})`);

            // Set target to ball position
            targetPosition = clickedBall.position.clone();
            isMovingToTarget = true;
            actionAfterMove = 'pickup';
            movementPhase = 'none'; // Reset phase for new movement

            // Show target indicator
            targetIndicator.position.copy(targetPosition);
            targetIndicator.position.y = 0.05;
            targetIndicator.visible = true;
        }
    } else {
        // Try to click on a target zone
        const targetObjects = targets.map(t => t.userData.platform);
        const targetIntersects = raycaster.intersectObjects(targetObjects);

        if (targetIntersects.length > 0) {
            const clickedTarget = targetIntersects[0].object;
            const targetGroup = targets.find(t => t.userData.platform === clickedTarget);

            if (targetGroup) {
                addTerminalLine(`Moving to drop at target (${targetGroup.position.x.toFixed(1)}, ${targetGroup.position.z.toFixed(1)})`);

                // Set target to drop zone
                targetPosition = targetGroup.position.clone();
                isMovingToTarget = true;
                actionAfterMove = 'drop';
                movementPhase = 'none'; // Reset phase for new movement

                // Show target indicator
                targetIndicator.position.copy(targetPosition);
                targetIndicator.position.y = 0.05;
                targetIndicator.visible = true;
            }
        }
    }
});

function handlePickDrop() {
    if (robotArm.heldBall) {
        const ball = robotArm.drop();
        if (ball) {
            const ballPos = ball.position.clone();

            let scored = false;
            for (const target of targets) {
                const dx = ballPos.x - target.position.x;
                const dz = ballPos.z - target.position.z;
                const distance = Math.sqrt(dx * dx + dz * dz);

                if (distance < 1.2) {
                    ball.userData.inTarget = true;
                    ball.userData.targetIndex = targets.indexOf(target);
                    updateScore(1);
                    scored = true;

                    // Visual feedback
                    target.userData.platform.material.emissive = new THREE.Color(0xFFFF00);
                    target.userData.platform.material.emissiveIntensity = 0.5;
                    setTimeout(() => {
                        target.userData.platform.material.emissive = new THREE.Color(0x000000);
                        target.userData.platform.material.emissiveIntensity = 0;
                    }, 500);

                    // Make ball disappear with animation
                    const disappearInterval = setInterval(() => {
                        ball.scale.multiplyScalar(0.9);
                        if (ball.scale.x < 0.1) {
                            clearInterval(disappearInterval);
                            ball.visible = false;
                            ball.position.y = -100;

                            // Check if all balls are collected
                            checkRespawn();
                        }
                    }, 30);
                    break;
                }
            }

            if (!scored) {
                ball.position.copy(ball.userData.originalPos);
            }
        }
    } else {
        const gripperPos = robotArm.getGripperPosition();

        for (const ball of balls) {
            if (!ball.userData.inTarget && ball.visible) {
                const distance = gripperPos.distanceTo(ball.position);
                if (distance < 1.2) {
                    robotArm.pickUp(ball);
                    break;
                }
            }
        }
    }
}

function checkRespawn() {
    const allCollected = balls.every(ball => ball.userData.inTarget);
    if (allCollected) {
        addTerminalLine('All orbs collected! Respawning...');
        orbsCollected = 0;
        orbsDisplay.textContent = '0';
        setTimeout(() => respawnAll(), 1000);
    }
}

// Helper function to check if position is too close to existing positions
function isPositionValid(newPos, existingPositions, minDistance) {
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

// Generate valid position within arm reach
function generateValidPosition(existingPositions, minDistance, minRadius, maxRadius, maxAttempts = 50) {
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
        const angle = Math.random() * Math.PI * 2;
        const radius = minRadius + Math.random() * (maxRadius - minRadius);
        const newPos = {
            x: Math.cos(angle) * radius,
            z: Math.sin(angle) * radius
        };

        if (isPositionValid(newPos, existingPositions, minDistance)) {
            return newPos;
        }
    }
    // Fallback: return a position even if not ideal
    const angle = Math.random() * Math.PI * 2;
    const radius = (minRadius + maxRadius) / 2;
    return {
        x: Math.cos(angle) * radius,
        z: Math.sin(angle) * radius
    };
}

function respawnAll() {
    const occupiedPositions = [];

    // First spawn targets (they need more space)
    // Min 2.5 units from base, max 4.0 units (guaranteed reachable)
    targets.forEach((target) => {
        const pos = generateValidPosition(occupiedPositions, 2.5, 2.5, 4.0);
        target.position.set(pos.x, 0, pos.z);
        target.userData.hasBall = false;
        occupiedPositions.push(pos);
    });

    // Then spawn balls
    // Min 2.0 units from base (safe distance), max 4.2 units (guaranteed reachable)
    balls.forEach((ball) => {
        const pos = generateValidPosition(occupiedPositions, 1.8, 2.0, 4.2);
        ball.position.set(pos.x, 0.35, pos.z);
        ball.userData.originalPos = ball.position.clone();
        ball.userData.inTarget = false;
        ball.visible = true;
        ball.scale.set(1, 1, 1);
        occupiedPositions.push(pos);
    });

    addTerminalLine('New positions generated');
}

// Update joint angle displays
function updateJointDisplays() {
    // Joint 1 - Base rotation
    const baseAngle = ((robotArm.currentBaseRotation + Math.PI) / (Math.PI * 2)) * 360;
    const baseAngleNormalized = Math.round(baseAngle % 180);
    document.getElementById('angle1-value').textContent = baseAngleNormalized;
    document.getElementById('gauge1').style.setProperty('--angle', `${(baseAngleNormalized / 180) * 360}deg`);

    // Joint 2 - Lower arm
    const lowerAngle = Math.abs(Math.round((robotArm.currentLowerRotation / Math.PI) * 180));
    document.getElementById('angle2-value').textContent = lowerAngle % 180;
    document.getElementById('gauge2').style.setProperty('--angle', `${((lowerAngle % 180) / 180) * 360}deg`);

    // Joint 3 - Upper arm
    const upperAngle = Math.abs(Math.round((robotArm.currentUpperRotation / Math.PI) * 180));
    document.getElementById('angle3-value').textContent = upperAngle % 180;
    document.getElementById('gauge3').style.setProperty('--angle', `${((upperAngle % 180) / 180) * 360}deg`);

    // Calculate velocity
    const currentPos = robotArm.getGripperPosition();
    const velocity = currentPos.distanceTo(lastGripperPos) * 60; // approximate m/s
    lastGripperPos.copy(currentPos);
    updateVelocityChart(Math.min(velocity, 20));
}

// Removed manual control sliders (no longer in UI)

// Movement Logs System
const movementLogs = document.getElementById('movement-logs');

function addMovementLog(message, type = 'action') {
    const timestamp = new Date().toLocaleTimeString();
    const logEntry = document.createElement('div');
    logEntry.className = `log-entry log-${type}`;
    logEntry.innerHTML = `<span class="log-timestamp">[${timestamp}]</span> ${message}`;
    movementLogs.appendChild(logEntry);
    movementLogs.scrollTop = movementLogs.scrollHeight;

    // Keep only last 50 entries
    while (movementLogs.children.length > 50) {
        movementLogs.removeChild(movementLogs.firstChild);
    }
}

// AI Control System
let aiMode = null; // 'chatgpt' or 'claude'
let apiKey = '';
let aiRunning = false;
let currentRound = 0;
let roundStats = {
    totalAttempts: 0,
    successfulPickups: 0,
    startTime: 0,
    pickupTimes: [],
    roundData: [] // Track each round separately
};

// UI Elements
const apiKeyInput = document.getElementById('api-key-input');
const chatgptBtn = document.getElementById('chatgpt-btn');
const claudeBtn = document.getElementById('claude-btn');
const startAiBtn = document.getElementById('start-ai-btn');
const stopAiBtn = document.getElementById('stop-ai-btn');
const aiStatsPanel = document.getElementById('ai-stats');

// API Key validation
apiKeyInput.addEventListener('input', () => {
    apiKey = apiKeyInput.value;
    startAiBtn.disabled = !apiKey.startsWith('sk-') || !aiMode;
});

// Mode selection
chatgptBtn.addEventListener('click', () => {
    aiMode = 'chatgpt';
    chatgptBtn.classList.add('active');
    claudeBtn.classList.remove('active');
    startAiBtn.disabled = !apiKey.startsWith('sk-');
    addMovementLog('ChatGPT mode selected', 'action');
});

claudeBtn.addEventListener('click', () => {
    aiMode = 'claude';
    claudeBtn.classList.add('active');
    chatgptBtn.classList.remove('active');
    startAiBtn.disabled = !apiKey.startsWith('sk-');
    addMovementLog('Claude mode selected (reasoning-focused)', 'action');
});

// Start AI mode
startAiBtn.addEventListener('click', async () => {
    if (!aiMode || !apiKey) return;

    aiRunning = true;
    currentRound = 0;
    roundStats = {
        totalAttempts: 0,
        successfulPickups: 0,
        startTime: Date.now(),
        pickupTimes: [],
        roundData: []
    };

    startAiBtn.style.display = 'none';
    stopAiBtn.style.display = 'block';
    aiStatsPanel.style.display = 'block';
    apiKeyInput.disabled = true;
    chatgptBtn.style.pointerEvents = 'none';
    claudeBtn.style.pointerEvents = 'none';

    addTerminalLine(`Starting AI mode: ${aiMode.toUpperCase()}`);
    addMovementLog(`🤖 AI Competition Started - Mode: ${aiMode.toUpperCase()}`, 'action');

    runAIRound();
});

// Stop AI mode
stopAiBtn.addEventListener('click', () => {
    aiRunning = false;
    startAiBtn.style.display = 'block';
    stopAiBtn.style.display = 'none';
    apiKeyInput.disabled = false;
    chatgptBtn.style.pointerEvents = 'auto';
    claudeBtn.style.pointerEvents = 'auto';

    addTerminalLine('AI mode stopped');
    addMovementLog('⏹ AI Competition Stopped', 'error');

    if (currentRound >= 3) {
        showFinalStats();
    }
});

// Run AI Round
async function runAIRound() {
    if (!aiRunning) return;

    currentRound++;
    document.getElementById('round-count').textContent = `${currentRound}/3`;

    addMovementLog(`\n═══ ROUND ${currentRound}/3 ═══`, 'action');
    addTerminalLine(`Round ${currentRound} starting...`);

    // Reset scene for new round
    respawnAll();

    // Collect all 6 balls in this round
    try {
        await collectAllBallsInRound();

        if (currentRound < 3 && aiRunning) {
            addMovementLog(`Round ${currentRound} complete! Moving to next round...`, 'action');
            setTimeout(() => runAIRound(), 2000);
        } else if (currentRound >= 3) {
            aiRunning = false;
            showFinalStats();
        }
    } catch (error) {
        addMovementLog(`❌ Error: ${error.message}`, 'error');
        addTerminalLine(`Error: ${error.message}`);
    }
}

// Collect all balls in the current round
async function collectAllBallsInRound() {
    let ballsCollectedThisRound = 0;
    const roundStartTime = Date.now();

    while (ballsCollectedThisRound < 6 && aiRunning) {
        // Get current scene data
        const sceneData = getSceneData();

        // If no balls left visible, we're done with this round
        if (sceneData.balls.length === 0) {
            break;
        }

        // Get AI decision
        const decision = await getAIDecision(sceneData);
        const beforePickups = roundStats.successfulPickups;
        await executeAIDecision(decision);
        const afterPickups = roundStats.successfulPickups;

        // Check if we successfully collected a ball
        if (afterPickups > beforePickups) {
            ballsCollectedThisRound++;
        }

        // Small delay between actions
        await new Promise(resolve => setTimeout(resolve, 500));
    }

    const roundTime = ((Date.now() - roundStartTime) / 1000).toFixed(1);
    roundStats.roundData.push({
        round: currentRound,
        ballsCollected: ballsCollectedThisRound,
        timeSeconds: roundTime
    });

    addMovementLog(`✓ Round ${currentRound} complete: ${ballsCollectedThisRound}/6 balls collected in ${roundTime}s`, 'action');
}

// Get scene data for AI
function getSceneData() {
    const ballPositions = balls.filter(b => b.visible && !b.userData.inTarget).map((ball, i) => ({
        id: i,
        x: ball.position.x.toFixed(2),
        y: ball.position.y.toFixed(2),
        z: ball.position.z.toFixed(2),
        distance: Math.sqrt(ball.position.x ** 2 + ball.position.z ** 2).toFixed(2)
    }));

    const targetPositions = targets.map((target, i) => ({
        id: i,
        x: target.position.x.toFixed(2),
        z: target.position.z.toFixed(2),
        distance: Math.sqrt(target.position.x ** 2 + target.position.z ** 2).toFixed(2)
    }));

    const armState = {
        rotation: armRotation.toFixed(2),
        reach: armReach.toFixed(2),
        height: armHeight.toFixed(2),
        holdingBall: !!robotArm.heldBall
    };

    return { balls: ballPositions, targets: targetPositions, arm: armState };
}

// Get AI decision from OpenAI API
async function getAIDecision(sceneData) {
    const systemPrompt = aiMode === 'chatgpt'
        ? `You are controlling a robot arm to pick up balls and place them in target zones. Be efficient and direct.`
        : `You are a thoughtful AI controlling a robot arm. Analyze the scene carefully, explain your reasoning, and make strategic decisions. Consider distances, arm positioning, and optimal paths.`;

    const userPrompt = `Current Scene:
Balls available: ${JSON.stringify(sceneData.balls)}
Target zones: ${JSON.stringify(sceneData.targets)}
Arm state: ${JSON.stringify(sceneData.arm)}

${aiMode === 'claude' ? 'Think step by step about the best strategy. Explain your reasoning.' : 'Choose the best ball and target.'}

Respond with JSON:
{
  "reasoning": "your detailed thought process",
  "action": "pick" or "drop",
  "ballId": <id> or null,
  "targetId": <id> or null
}`;

    addMovementLog(`🧠 Querying ${aiMode.toUpperCase()} API...`, 'reasoning');

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify({
            model: 'gpt-4',
            messages: [
                { role: 'system', content: systemPrompt },
                { role: 'user', content: userPrompt }
            ],
            temperature: aiMode === 'claude' ? 0.8 : 0.5
        })
    });

    if (!response.ok) {
        throw new Error(`API Error: ${response.status}`);
    }

    const data = await response.json();
    const content = data.choices[0].message.content;

    // Parse JSON from response
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
        throw new Error('Invalid AI response format');
    }

    const decision = JSON.parse(jsonMatch[0]);
    addMovementLog(`💭 Reasoning: ${decision.reasoning}`, 'reasoning');

    return decision;
}

// Execute AI decision
async function executeAIDecision(decision) {
    roundStats.totalAttempts++;

    if (decision.action === 'pick' && decision.ballId !== null) {
        const ball = balls[decision.ballId];
        if (ball && ball.visible && !ball.userData.inTarget) {
            addMovementLog(`→ Picking up ball ${decision.ballId}`, 'action');

            // Simulate click on ball
            targetPosition = ball.position.clone();
            isMovingToTarget = true;
            actionAfterMove = 'pickup';
            movementPhase = 'none';
            targetIndicator.position.copy(targetPosition);
            targetIndicator.position.y = 0.05;
            targetIndicator.visible = true;

            // Wait for pickup to complete
            await waitForAction();
            roundStats.successfulPickups++;
            roundStats.pickupTimes.push(Date.now() - roundStats.startTime);
        }
    } else if (decision.action === 'drop' && decision.targetId !== null && robotArm.heldBall) {
        const target = targets[decision.targetId];
        if (target) {
            addMovementLog(`↓ Dropping at target ${decision.targetId}`, 'action');

            // Simulate click on target
            targetPosition = target.position.clone();
            isMovingToTarget = true;
            actionAfterMove = 'drop';
            movementPhase = 'none';
            targetIndicator.position.copy(targetPosition);
            targetIndicator.position.y = 0.05;
            targetIndicator.visible = true;

            await waitForAction();
        }
    }

    updateAIStats();
}

// Wait for arm to complete action
function waitForAction() {
    return new Promise(resolve => {
        const checkInterval = setInterval(() => {
            if (!isMovingToTarget && !targetPosition) {
                clearInterval(checkInterval);
                resolve();
            }
        }, 100);

        // Timeout after 10 seconds
        setTimeout(() => {
            clearInterval(checkInterval);
            resolve();
        }, 10000);
    });
}

// Update AI stats display
function updateAIStats() {
    document.getElementById('balls-collected').textContent = `${roundStats.successfulPickups}/6`;
    const successRate = roundStats.totalAttempts > 0
        ? ((roundStats.successfulPickups / roundStats.totalAttempts) * 100).toFixed(0)
        : 0;
    document.getElementById('success-rate').textContent = `${successRate}%`;

    const avgTime = roundStats.pickupTimes.length > 0
        ? (roundStats.pickupTimes.reduce((a, b) => a + b, 0) / roundStats.pickupTimes.length / 1000).toFixed(1)
        : 0;
    document.getElementById('avg-time').textContent = `${avgTime}s`;
}

// Show final statistics
function showFinalStats() {
    addMovementLog(`\n═══ FINAL STATISTICS ═══`, 'action');
    addMovementLog(`Mode: ${aiMode.toUpperCase()}`, 'action');
    addMovementLog(`Rounds Completed: ${currentRound}/3`, 'action');
    addMovementLog(`Total Balls Collected: ${roundStats.successfulPickups}`, 'action');
    addMovementLog(`Success Rate: ${document.getElementById('success-rate').textContent}`, 'action');
    addMovementLog(`Avg Time per Ball: ${document.getElementById('avg-time').textContent}`, 'action');

    addTerminalLine('═══ Competition Complete ═══');
    addTerminalLine(`Final Score: ${score}`);

    // Show modal with detailed stats
    showStatsModal();
}

// Show stats modal overlay
function showStatsModal() {
    // Create modal overlay
    const modal = document.createElement('div');
    modal.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        right: 0;
        bottom: 0;
        background: rgba(0, 0, 0, 0.85);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 10000;
        font-family: 'Roboto Mono', monospace;
    `;

    // Create stats panel
    const statsPanel = document.createElement('div');
    statsPanel.style.cssText = `
        background: linear-gradient(135deg, #d4d4d4 0%, #b8b8b8 100%);
        border: 4px solid #FF9966;
        padding: 30px;
        max-width: 600px;
        width: 90%;
        max-height: 80vh;
        overflow-y: auto;
        box-shadow: 0 0 30px rgba(255, 153, 102, 0.5);
    `;

    // Build stats HTML
    let roundsHTML = '';
    roundStats.roundData.forEach((round) => {
        roundsHTML += `
            <div style="padding: 12px; margin: 8px 0; background: rgba(0,0,0,0.1); border-left: 4px solid #FF9966;">
                <div style="font-size: 14px; font-weight: 700; color: #FF9966; margin-bottom: 6px;">
                    Round ${round.round}
                </div>
                <div style="font-size: 11px; color: #333;">
                    Balls Collected: <span style="color: #FF9966; font-weight: 700;">${round.ballsCollected}/6</span><br>
                    Time: <span style="color: #FF9966; font-weight: 700;">${round.timeSeconds}s</span>
                </div>
            </div>
        `;
    });

    const totalBalls = roundStats.roundData.reduce((sum, r) => sum + r.ballsCollected, 0);
    const totalTime = roundStats.roundData.reduce((sum, r) => sum + parseFloat(r.timeSeconds), 0).toFixed(1);
    const avgTimePerBall = totalBalls > 0 ? (totalTime / totalBalls).toFixed(2) : '0';

    statsPanel.innerHTML = `
        <div style="text-align: center; margin-bottom: 25px;">
            <div style="font-size: 24px; font-weight: 700; color: #333; margin-bottom: 8px;">
                ${aiMode === 'chatgpt' ? '🤖' : '🧠'} ${aiMode.toUpperCase()} COMPETITION RESULTS
            </div>
            <div style="font-size: 12px; color: #666;">
                3-Round Performance Summary
            </div>
        </div>

        <div style="background: rgba(255, 153, 102, 0.2); padding: 15px; margin-bottom: 20px; border: 2px solid #FF9966;">
            <div style="font-size: 13px; font-weight: 700; color: #333; margin-bottom: 12px; text-transform: uppercase;">
                Overall Statistics
            </div>
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px; font-size: 11px;">
                <div>
                    <div style="color: #666;">Total Balls Collected</div>
                    <div style="font-size: 20px; font-weight: 700; color: #FF9966;">${totalBalls}/18</div>
                </div>
                <div>
                    <div style="color: #666;">Success Rate</div>
                    <div style="font-size: 20px; font-weight: 700; color: #FF9966;">${((totalBalls / 18) * 100).toFixed(0)}%</div>
                </div>
                <div>
                    <div style="color: #666;">Total Time</div>
                    <div style="font-size: 20px; font-weight: 700; color: #FF9966;">${totalTime}s</div>
                </div>
                <div>
                    <div style="color: #666;">Avg Time/Ball</div>
                    <div style="font-size: 20px; font-weight: 700; color: #FF9966;">${avgTimePerBall}s</div>
                </div>
            </div>
        </div>

        <div style="margin-bottom: 20px;">
            <div style="font-size: 13px; font-weight: 700; color: #333; margin-bottom: 10px; text-transform: uppercase;">
                Round Breakdown
            </div>
            ${roundsHTML}
        </div>

        <button onclick="this.parentElement.parentElement.remove()" style="
            width: 100%;
            padding: 12px;
            font-family: 'Roboto Mono', monospace;
            font-size: 12px;
            font-weight: 700;
            border: 2px solid #888;
            background: linear-gradient(180deg, #FF9966 0%, #FF8844 100%);
            color: #000;
            cursor: pointer;
            text-transform: uppercase;
            letter-spacing: 1px;
        ">
            CLOSE
        </button>
    `;

    modal.appendChild(statsPanel);
    document.body.appendChild(modal);

    // Close on background click
    modal.addEventListener('click', (e) => {
        if (e.target === modal) {
            modal.remove();
        }
    });
}

// Reset button
document.getElementById('reset-btn').addEventListener('click', () => {
    addTerminalLine('System reset initiated');
    respawnAll();
    armRotation = 0;
    armReach = 4;

    if (aiRunning) {
        aiRunning = false;
        startAiBtn.style.display = 'block';
        stopAiBtn.style.display = 'none';
        aiStatsPanel.style.display = 'none';
        apiKeyInput.disabled = false;
        chatgptBtn.style.pointerEvents = 'auto';
        claudeBtn.style.pointerEvents = 'auto';
    }
});

// Window resize
window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    composer.setSize(window.innerWidth, window.innerHeight);
});

// Initialize positions on load
respawnAll();
addTerminalLine('System online');
addTerminalLine('Robot arm initialized');
addTerminalLine('Ready for operation');

// Initial movement logs
addMovementLog('🤖 System initialized', 'action');
addMovementLog('Arm calibration complete', 'action');
addMovementLog('Ready for manual or AI control', 'action');

// Animation loop
let time = 0;
let frameCount = 0;
function animate() {
    requestAnimationFrame(animate);
    time += 0.01;
    frameCount++;

    updateArmWithKeys();
    robotArm.update();
    controls.update(); // Update orbit controls

    // Update UI displays every 5 frames for performance
    if (frameCount % 5 === 0) {
        updateJointDisplays();
    }

    // Animate balls slightly
    balls.forEach((ball, i) => {
        if (!ball.userData.inTarget && robotArm.heldBall !== ball) {
            ball.rotation.y += 0.01;
            ball.position.y = ball.userData.originalPos.y + Math.sin(time * 2 + i) * 0.03;
        }
    });

    composer.render();
}

animate();
