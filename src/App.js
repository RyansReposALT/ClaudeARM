import * as THREE from 'three';
import { Scene } from './core/Scene.js';
import { RobotArm } from './entities/RobotArm.js';
import { GameManager } from './managers/GameManager.js';
import { ArmController } from './controllers/ArmController.js';
import { InputController } from './controllers/InputController.js';
import { UIManager } from './ui/UIManager.js';
import { AIService } from './ai/AIService.js';
import { config } from './config/config.js';

export class App {
    constructor() {
        this.setupCore();
        this.setupEntities();
        this.setupControllers();
        this.setupUI();
        this.setupInteraction();
        this.setupEventListeners();
        this.start();
    }

    setupCore() {
        const container = document.getElementById('canvas-container');
        this.sceneManager = new Scene(container);
        this.time = 0;
        this.frameCount = 0;
        this.lastGripperPos = new THREE.Vector3();
    }

    setupEntities() {
        this.robotArm = new RobotArm();
        this.sceneManager.add(this.robotArm.getGroup());
        this.gameManager = new GameManager(this.sceneManager.getScene());
    }

    setupControllers() {
        this.armController = new ArmController(this.robotArm);
        this.inputController = new InputController();
    }

    setupUI() {
        this.uiManager = new UIManager();
        this.uiManager.addTerminalLine('System online');
        this.uiManager.addTerminalLine('Robot arm initialized');
        this.uiManager.addTerminalLine('Ready for operation');
        this.uiManager.addMovementLog('System initialized', 'action');
        this.uiManager.addMovementLog('Arm calibration complete', 'action');
        this.uiManager.addMovementLog('Ready for manual or AI control', 'action');
    }

    setupInteraction() {
        this.raycaster = new THREE.Raycaster();
        this.mouse = new THREE.Vector2();
        this.hoveredObject = null;

        // Target indicator
        const targetIndicatorGeometry = new THREE.CylinderGeometry(0.3, 0.3, 0.1, 32);
        const targetIndicatorMaterial = new THREE.MeshBasicMaterial({
            color: 0x00ff00,
            transparent: true,
            opacity: 0.6
        });
        this.targetIndicator = new THREE.Mesh(targetIndicatorGeometry, targetIndicatorMaterial);
        this.targetIndicator.rotation.x = Math.PI / 2;
        this.targetIndicator.visible = false;
        this.sceneManager.add(this.targetIndicator);
    }

    setupEventListeners() {
        const renderer = this.sceneManager.getRenderer();

        // Mouse move for hover effects
        renderer.domElement.addEventListener('mousemove', (event) => this.onMouseMove(event));

        // Click for interaction
        renderer.domElement.addEventListener('click', (event) => this.onClick(event));

        // Reset button
        document.getElementById('reset-btn').addEventListener('click', () => this.reset());

        // Window resize
        window.addEventListener('resize', () => this.sceneManager.handleResize());

        // AI controls
        this.setupAIControls();
    }

    setupAIControls() {
        const apiKeyInput = document.getElementById('api-key-input');
        const apiKeyLabel = document.getElementById('api-key-label');
        const openaiProviderBtn = document.getElementById('openai-provider-btn');
        const anthropicProviderBtn = document.getElementById('anthropic-provider-btn');
        const chatgptBtn = document.getElementById('chatgpt-btn');
        const claudeBtn = document.getElementById('claude-btn');
        const startAiBtn = document.getElementById('start-ai-btn');
        const stopAiBtn = document.getElementById('stop-ai-btn');

        this.aiMode = null;
        this.aiProvider = 'openai';
        this.aiRunning = false;
        this.aiService = null;

        // Try to load API key from config
        if (config.openai.apiKey) {
            apiKeyInput.value = config.openai.apiKey;
        }

        const validateApiKey = () => {
            const apiKey = apiKeyInput.value.trim();
            const isValidOpenAI = apiKey.startsWith('sk-');
            const isValidAnthropic = apiKey.startsWith('sk-ant-');

            if (this.aiProvider === 'openai') {
                startAiBtn.disabled = !isValidOpenAI || !this.aiMode;
            } else {
                startAiBtn.disabled = !isValidAnthropic || !this.aiMode;
            }
        };

        apiKeyInput.addEventListener('input', validateApiKey);

        openaiProviderBtn.addEventListener('click', () => {
            this.aiProvider = 'openai';
            openaiProviderBtn.classList.add('active');
            anthropicProviderBtn.classList.remove('active');
            apiKeyLabel.textContent = 'OpenAI API Key';
            apiKeyInput.placeholder = 'Enter API key (sk-...)';
            this.uiManager.addMovementLog('OpenAI provider selected', 'action');
            validateApiKey();
        });

        anthropicProviderBtn.addEventListener('click', () => {
            this.aiProvider = 'anthropic';
            anthropicProviderBtn.classList.add('active');
            openaiProviderBtn.classList.remove('active');
            apiKeyLabel.textContent = 'Anthropic API Key';
            apiKeyInput.placeholder = 'Enter API key (sk-ant-...)';
            this.uiManager.addMovementLog('Anthropic (Claude) provider selected', 'action');
            validateApiKey();
        });

        chatgptBtn.addEventListener('click', () => {
            this.aiMode = 'chatgpt';
            chatgptBtn.classList.add('active');
            claudeBtn.classList.remove('active');
            this.uiManager.addMovementLog('ChatGPT mode selected', 'action');
            validateApiKey();
        });

        claudeBtn.addEventListener('click', () => {
            this.aiMode = 'claude';
            claudeBtn.classList.add('active');
            chatgptBtn.classList.remove('active');
            this.uiManager.addMovementLog('Claude mode selected (reasoning-focused)', 'action');
            validateApiKey();
        });

        startAiBtn.addEventListener('click', () => this.startAI(apiKeyInput.value));
        stopAiBtn.addEventListener('click', () => this.stopAI());
    }

    onMouseMove(event) {
        const rect = this.sceneManager.getRenderer().domElement.getBoundingClientRect();
        this.mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
        this.mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

        this.raycaster.setFromCamera(this.mouse, this.sceneManager.getCamera());

        if (this.hoveredObject) {
            this.hoveredObject.scale.set(1, 1, 1);
            this.hoveredObject = null;
            this.sceneManager.getRenderer().domElement.style.cursor = 'default';
        }

        if (!this.robotArm.heldBall) {
            const balls = this.gameManager.getBalls()
                .filter(b => b.isVisible() && !b.isInTarget())
                .map(b => b.getMesh());
            const ballIntersects = this.raycaster.intersectObjects(balls);
            if (ballIntersects.length > 0) {
                this.hoveredObject = ballIntersects[0].object;
                this.hoveredObject.scale.set(1.2, 1.2, 1.2);
                this.sceneManager.getRenderer().domElement.style.cursor = 'pointer';
            }
        } else {
            const platforms = this.gameManager.getTargets().map(t => t.getPlatform());
            const targetIntersects = this.raycaster.intersectObjects(platforms);
            if (targetIntersects.length > 0) {
                this.hoveredObject = targetIntersects[0].object;
                this.hoveredObject.scale.set(1.1, 1.5, 1.1);
                this.sceneManager.getRenderer().domElement.style.cursor = 'pointer';
            }
        }
    }

    onClick(event) {
        const rect = this.sceneManager.getRenderer().domElement.getBoundingClientRect();
        this.mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
        this.mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

        this.raycaster.setFromCamera(this.mouse, this.sceneManager.getCamera());

        if (!this.robotArm.heldBall) {
            const balls = this.gameManager.getBalls()
                .filter(b => b.isVisible() && !b.isInTarget())
                .map(b => b.getMesh());
            const ballIntersects = this.raycaster.intersectObjects(balls);

            console.log('Click detected, ball intersects:', ballIntersects.length);

            if (ballIntersects.length > 0) {
                const clickedBall = ballIntersects[0].object;
                const ballPos = clickedBall.position;
                console.log('Setting target to ball position:', ballPos);
                this.uiManager.addTerminalLine(`Moving to pick up ball at (${ballPos.x.toFixed(1)}, ${ballPos.z.toFixed(1)})`);

                this.armController.setTarget(ballPos, 'pickup');
                this.targetIndicator.position.copy(ballPos);
                this.targetIndicator.position.y = 0.05;
                this.targetIndicator.visible = true;
            }
        } else {
            const platforms = this.gameManager.getTargets().map(t => t.getPlatform());
            const targetIntersects = this.raycaster.intersectObjects(platforms);

            if (targetIntersects.length > 0) {
                const clickedPlatform = targetIntersects[0].object;
                const target = this.gameManager.getTargets().find(t => t.getPlatform() === clickedPlatform);

                if (target) {
                    const targetPos = target.getPosition();
                    this.uiManager.addTerminalLine(`Moving to drop at target (${targetPos.x.toFixed(1)}, ${targetPos.z.toFixed(1)})`);

                    this.armController.setTarget(targetPos, 'drop');
                    this.targetIndicator.position.copy(targetPos);
                    this.targetIndicator.position.y = 0.05;
                    this.targetIndicator.visible = true;
                }
            }
        }
    }

    handlePickDrop() {
        console.log('handlePickDrop called, heldBall:', this.robotArm.heldBall);

        if (this.robotArm.heldBall) {
            const ball = this.robotArm.drop();
            if (ball) {
                const ballObj = this.gameManager.getBalls().find(b => b.getMesh() === ball);
                const target = this.gameManager.checkBallInTarget(ballObj);

                if (target) {
                    this.gameManager.scoreBall(ballObj, target).then(score => {
                        this.uiManager.updateScore(score);
                        this.uiManager.updateOrbsCollected(this.gameManager.getOrbsCollected());
                        this.uiManager.addTerminalLine(`Orb collected! Score: ${score}`);

                        if (this.gameManager.checkAllCollected()) {
                            this.uiManager.addTerminalLine('All orbs collected! Respawning...');
                            this.gameManager.resetOrbsCollected();
                            this.uiManager.updateOrbsCollected(0);
                            setTimeout(() => this.gameManager.spawnAll(), 1000);
                        }
                    });
                } else {
                    ballObj.setPosition(ballObj.originalPos);
                }
            }
        } else {
            const gripperPos = this.robotArm.getGripperPosition();
            console.log('Gripper position:', gripperPos);

            for (const ball of this.gameManager.getBalls()) {
                if (!ball.isInTarget() && ball.isVisible()) {
                    const distance = gripperPos.distanceTo(ball.getPosition());
                    console.log('Distance to ball:', distance, 'Ball pos:', ball.getPosition());
                    if (distance < 1.2) {
                        console.log('Picking up ball!');
                        this.robotArm.pickUp(ball.getMesh());
                        break;
                    }
                }
            }
        }
    }

    updateManualControls() {
        if (this.inputController.isKeyPressed('ArrowLeft')) {
            this.armController.manualRotate(Math.PI / 180);
        }
        if (this.inputController.isKeyPressed('ArrowRight')) {
            this.armController.manualRotate(-Math.PI / 180);
        }
        if (this.inputController.isKeyPressed('ArrowUp')) {
            this.armController.manualAdjustReach(0.02);
        }
        if (this.inputController.isKeyPressed('ArrowDown')) {
            this.armController.manualAdjustReach(-0.02);
        }
    }

    async startAI(apiKey) {
        this.aiService = new AIService(apiKey, this.aiMode, this.aiProvider);
        this.aiRunning = true;
        this.currentRound = 0;
        this.roundStats = {
            totalAttempts: 0,
            successfulPickups: 0,
            startTime: Date.now(),
            pickupTimes: [],
            roundData: []
        };

        document.getElementById('start-ai-btn').style.display = 'none';
        document.getElementById('stop-ai-btn').style.display = 'block';
        this.uiManager.showAIStats(true);
        document.getElementById('api-key-input').disabled = true;
        document.getElementById('chatgpt-btn').style.pointerEvents = 'none';
        document.getElementById('claude-btn').style.pointerEvents = 'none';
        document.getElementById('openai-provider-btn').style.pointerEvents = 'none';
        document.getElementById('anthropic-provider-btn').style.pointerEvents = 'none';

        this.uiManager.addTerminalLine(`Starting AI mode: ${this.aiMode.toUpperCase()} (${this.aiProvider.toUpperCase()})`);
        this.uiManager.addMovementLog(`AI Competition Started - Mode: ${this.aiMode.toUpperCase()} | Provider: ${this.aiProvider.toUpperCase()}`, 'action');

        this.runAIRound();
    }

    stopAI() {
        this.aiRunning = false;
        document.getElementById('start-ai-btn').style.display = 'block';
        document.getElementById('stop-ai-btn').style.display = 'none';
        document.getElementById('api-key-input').disabled = false;
        document.getElementById('chatgpt-btn').style.pointerEvents = 'auto';
        document.getElementById('claude-btn').style.pointerEvents = 'auto';
        document.getElementById('openai-provider-btn').style.pointerEvents = 'auto';
        document.getElementById('anthropic-provider-btn').style.pointerEvents = 'auto';

        this.uiManager.addTerminalLine('AI mode stopped');
        this.uiManager.addMovementLog('AI Competition Stopped', 'error');

        if (this.currentRound >= 3) {
            this.showFinalAIStats();
        }
    }

    async runAIRound() {
        if (!this.aiRunning) return;

        this.currentRound++;
        this.uiManager.updateAIStats({ ...this.roundStats, currentRound: this.currentRound });

        this.uiManager.addMovementLog(`\n=== ROUND ${this.currentRound}/3 ===`, 'action');
        this.uiManager.addTerminalLine(`Round ${this.currentRound} starting...`);

        this.gameManager.spawnAll();

        try {
            await this.collectAllBallsInRound();

            if (this.currentRound < 3 && this.aiRunning) {
                this.uiManager.addMovementLog(`Round ${this.currentRound} complete! Moving to next round...`, 'action');
                setTimeout(() => this.runAIRound(), 2000);
            } else if (this.currentRound >= 3) {
                this.aiRunning = false;
                this.showFinalAIStats();
            }
        } catch (error) {
            this.uiManager.addMovementLog(`Error: ${error.message}`, 'error');
            this.uiManager.addTerminalLine(`Error: ${error.message}`);
        }
    }

    async collectAllBallsInRound() {
        let ballsCollectedThisRound = 0;
        const roundStartTime = Date.now();

        while (ballsCollectedThisRound < 6 && this.aiRunning) {
            const armState = {
                rotation: this.armController.armRotation.toFixed(2),
                reach: this.armController.armReach.toFixed(2),
                height: this.armController.armHeight.toFixed(2),
                holdingBall: !!this.robotArm.heldBall
            };

            const sceneData = this.gameManager.getSceneData(armState);

            if (sceneData.balls.length === 0) {
                break;
            }

            const decision = await this.aiService.getDecision(sceneData);
            this.uiManager.addMovementLog(`Reasoning: ${decision.reasoning}`, 'reasoning');

            const beforePickups = this.roundStats.successfulPickups;
            await this.executeAIDecision(decision);
            const afterPickups = this.roundStats.successfulPickups;

            if (afterPickups > beforePickups) {
                ballsCollectedThisRound++;
            }

            this.uiManager.updateAIStats({ ...this.roundStats, currentRound: this.currentRound });

            await new Promise(resolve => setTimeout(resolve, 500));
        }

        const roundTime = ((Date.now() - roundStartTime) / 1000).toFixed(1);
        this.roundStats.roundData.push({
            round: this.currentRound,
            ballsCollected: ballsCollectedThisRound,
            timeSeconds: roundTime
        });

        this.uiManager.addMovementLog(`Round ${this.currentRound} complete: ${ballsCollectedThisRound}/6 balls collected in ${roundTime}s`, 'action');
    }

    async executeAIDecision(decision) {
        this.roundStats.totalAttempts++;

        if (decision.action === 'pick' && decision.ballId !== null) {
            const ball = this.gameManager.getBalls()[decision.ballId];
            if (ball && ball.isVisible() && !ball.isInTarget()) {
                this.uiManager.addMovementLog(`Picking up ball ${decision.ballId}`, 'action');

                this.armController.setTarget(ball.getPosition(), 'pickup');
                this.targetIndicator.position.copy(ball.getPosition());
                this.targetIndicator.position.y = 0.05;
                this.targetIndicator.visible = true;

                await this.waitForAction();
                this.roundStats.successfulPickups++;
                this.roundStats.pickupTimes.push(Date.now() - this.roundStats.startTime);
            }
        } else if (decision.action === 'drop' && decision.targetId !== null && this.robotArm.heldBall) {
            const target = this.gameManager.getTargets()[decision.targetId];
            if (target) {
                this.uiManager.addMovementLog(`Dropping at target ${decision.targetId}`, 'action');

                this.armController.setTarget(target.getPosition(), 'drop');
                this.targetIndicator.position.copy(target.getPosition());
                this.targetIndicator.position.y = 0.05;
                this.targetIndicator.visible = true;

                await this.waitForAction();
            }
        }
    }

    waitForAction() {
        return new Promise(resolve => {
            const checkInterval = setInterval(() => {
                if (!this.armController.isMoving()) {
                    clearInterval(checkInterval);
                    resolve();
                }
            }, 100);

            setTimeout(() => {
                clearInterval(checkInterval);
                resolve();
            }, 10000);
        });
    }

    showFinalAIStats() {
        this.uiManager.addMovementLog(`\n=== FINAL STATISTICS ===`, 'action');
        this.uiManager.addMovementLog(`Mode: ${this.aiMode.toUpperCase()}`, 'action');
        this.uiManager.addMovementLog(`Rounds Completed: ${this.currentRound}/3`, 'action');
        this.uiManager.addMovementLog(`Total Balls Collected: ${this.roundStats.successfulPickups}`, 'action');

        this.uiManager.addTerminalLine('=== Competition Complete ===');
        this.uiManager.addTerminalLine(`Final Score: ${this.gameManager.getScore()}`);

        this.uiManager.showFinalStats(this.roundStats, this.aiMode);
    }

    reset() {
        this.uiManager.addTerminalLine('System reset initiated');
        this.gameManager.reset();
        this.armController.reset();

        if (this.aiRunning) {
            this.stopAI();
            this.uiManager.showAIStats(false);
        }
    }

    update() {
        this.time += 0.01;
        this.frameCount++;

        if (!this.armController.isMoving()) {
            this.updateManualControls();
        }

        const result = this.armController.update();
        if (result.reached) {
            console.log('Target reached! Action:', result.action);
            this.targetIndicator.visible = false;
            if (result.action === 'pickup' || result.action === 'drop') {
                setTimeout(() => this.handlePickDrop(), 200);
                this.uiManager.addTerminalLine(result.action === 'pickup' ? 'Picking up ball...' : 'Dropping ball...');
            }
        }

        this.robotArm.update();
        this.sceneManager.update();
        this.gameManager.update(this.time);

        if (this.frameCount % 5 === 0) {
            const angles = this.robotArm.getAngles();
            this.uiManager.updateJointDisplays(angles);

            const currentPos = this.robotArm.getGripperPosition();
            const velocity = currentPos.distanceTo(this.lastGripperPos) * 60;
            this.lastGripperPos.copy(currentPos);
            this.uiManager.updateVelocityChart(Math.min(velocity, 20));
        }
    }

    render() {
        this.sceneManager.render();
    }

    start() {
        const animate = () => {
            requestAnimationFrame(animate);
            this.update();
            this.render();
        };
        animate();
    }
}
