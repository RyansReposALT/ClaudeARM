export class UIManager {
    constructor() {
        this.elements = {
            scoreValue: document.getElementById('score-value'),
            orbsCollected: document.getElementById('orbs-collected'),
            terminal: document.getElementById('terminal'),
            timeDisplay: document.getElementById('time-display'),
            movementLogs: document.getElementById('movement-logs'),
            speedValue: document.getElementById('speed-value'),
            velocityCanvas: document.getElementById('velocity-canvas'),
            angle1Value: document.getElementById('angle1-value'),
            angle2Value: document.getElementById('angle2-value'),
            angle3Value: document.getElementById('angle3-value'),
            gauge1: document.getElementById('gauge1'),
            gauge2: document.getElementById('gauge2'),
            gauge3: document.getElementById('gauge3'),
            roundCount: document.getElementById('round-count'),
            ballsCollected: document.getElementById('balls-collected'),
            successRate: document.getElementById('success-rate'),
            avgTime: document.getElementById('avg-time'),
            aiStats: document.getElementById('ai-stats')
        };

        this.velocityData = new Array(100).fill(0);
        this.velocityCtx = this.elements.velocityCanvas.getContext('2d');
        this.elements.velocityCanvas.width = this.elements.velocityCanvas.offsetWidth;
        this.elements.velocityCanvas.height = this.elements.velocityCanvas.offsetHeight;

        this.startClock();
    }

    updateScore(score) {
        this.elements.scoreValue.textContent = score;
    }

    updateOrbsCollected(orbs) {
        this.elements.orbsCollected.textContent = orbs;
    }

    addTerminalLine(text) {
        const line = document.createElement('div');
        line.className = 'terminal-line';
        line.innerHTML = `<span class="terminal-prompt">>></span> ${text}`;
        this.elements.terminal.appendChild(line);
        this.elements.terminal.scrollTop = this.elements.terminal.scrollHeight;

        if (this.elements.terminal.children.length > 20) {
            this.elements.terminal.removeChild(this.elements.terminal.children[0]);
        }
    }

    addMovementLog(message, type = 'action') {
        const timestamp = new Date().toLocaleTimeString();
        const logEntry = document.createElement('div');
        logEntry.className = `log-entry log-${type}`;
        logEntry.innerHTML = `<span class="log-timestamp">[${timestamp}]</span> ${message}`;
        this.elements.movementLogs.appendChild(logEntry);
        this.elements.movementLogs.scrollTop = this.elements.movementLogs.scrollHeight;

        while (this.elements.movementLogs.children.length > 50) {
            this.elements.movementLogs.removeChild(this.elements.movementLogs.firstChild);
        }
    }

    updateJointDisplays(angles) {
        const baseAngle = ((angles.base + Math.PI) / (Math.PI * 2)) * 360;
        const baseAngleNormalized = Math.round(baseAngle % 180);
        this.elements.angle1Value.textContent = baseAngleNormalized;
        this.elements.gauge1.style.setProperty('--angle', `${(baseAngleNormalized / 180) * 360}deg`);

        const lowerAngle = Math.abs(Math.round((angles.lower / Math.PI) * 180));
        this.elements.angle2Value.textContent = lowerAngle % 180;
        this.elements.gauge2.style.setProperty('--angle', `${((lowerAngle % 180) / 180) * 360}deg`);

        const upperAngle = Math.abs(Math.round((angles.upper / Math.PI) * 180));
        this.elements.angle3Value.textContent = upperAngle % 180;
        this.elements.gauge3.style.setProperty('--angle', `${((upperAngle % 180) / 180) * 360}deg`);
    }

    updateVelocityChart(currentSpeed) {
        this.velocityData.push(currentSpeed);
        if (this.velocityData.length > 100) this.velocityData.shift();

        this.velocityCtx.clearRect(0, 0, this.elements.velocityCanvas.width, this.elements.velocityCanvas.height);
        this.velocityCtx.strokeStyle = '#667eea';
        this.velocityCtx.lineWidth = 2;
        this.velocityCtx.beginPath();

        const step = this.elements.velocityCanvas.width / this.velocityData.length;
        this.velocityData.forEach((value, i) => {
            const x = i * step;
            const y = this.elements.velocityCanvas.height - (value * 10);
            if (i === 0) {
                this.velocityCtx.moveTo(x, y);
            } else {
                this.velocityCtx.lineTo(x, y);
            }
        });
        this.velocityCtx.stroke();

        this.elements.speedValue.textContent = currentSpeed.toFixed(2);
    }

    updateAIStats(stats) {
        this.elements.roundCount.textContent = `${stats.currentRound}/3`;
        this.elements.ballsCollected.textContent = `${stats.successfulPickups}/6`;

        const successRate = stats.totalAttempts > 0
            ? ((stats.successfulPickups / stats.totalAttempts) * 100).toFixed(0)
            : 0;
        this.elements.successRate.textContent = `${successRate}%`;

        const avgTime = stats.pickupTimes.length > 0
            ? (stats.pickupTimes.reduce((a, b) => a + b, 0) / stats.pickupTimes.length / 1000).toFixed(1)
            : 0;
        this.elements.avgTime.textContent = `${avgTime}s`;
    }

    showAIStats(show) {
        this.elements.aiStats.style.display = show ? 'block' : 'none';
    }

    startClock() {
        const updateClock = () => {
            const now = new Date();
            const hours = String(now.getHours()).padStart(2, '0');
            const minutes = String(now.getMinutes()).padStart(2, '0');
            const seconds = String(now.getSeconds()).padStart(2, '0');
            this.elements.timeDisplay.textContent = `${hours}:${minutes}:${seconds}`;
        };
        setInterval(updateClock, 1000);
        updateClock();
    }

    showFinalStats(stats, mode) {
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

        const totalBalls = stats.roundData.reduce((sum, r) => sum + r.ballsCollected, 0);
        const totalTime = stats.roundData.reduce((sum, r) => sum + parseFloat(r.timeSeconds), 0).toFixed(1);
        const avgTimePerBall = totalBalls > 0 ? (totalTime / totalBalls).toFixed(2) : '0';

        let roundsHTML = '';
        stats.roundData.forEach((round) => {
            roundsHTML += `
                <div style="padding: 12px; margin: 8px 0; background: rgba(0,0,0,0.1); border-left: 4px solid #667eea;">
                    <div style="font-size: 14px; font-weight: 700; color: #667eea; margin-bottom: 6px;">
                        Round ${round.round}
                    </div>
                    <div style="font-size: 11px; color: #e0e6ed;">
                        Balls Collected: <span style="color: #667eea; font-weight: 700;">${round.ballsCollected}/6</span><br>
                        Time: <span style="color: #667eea; font-weight: 700;">${round.timeSeconds}s</span>
                    </div>
                </div>
            `;
        });

        const statsPanel = document.createElement('div');
        statsPanel.style.cssText = `
            background: linear-gradient(135deg, #1a1f2e 0%, #0f1419 100%);
            border: 4px solid #667eea;
            padding: 30px;
            max-width: 600px;
            width: 90%;
            max-height: 80vh;
            overflow-y: auto;
            box-shadow: 0 0 30px rgba(102, 126, 234, 0.5);
            border-radius: 8px;
        `;

        statsPanel.innerHTML = `
            <div style="text-align: center; margin-bottom: 25px;">
                <div style="font-size: 24px; font-weight: 700; color: #667eea; margin-bottom: 8px;">
                    ${mode.toUpperCase()} COMPETITION RESULTS
                </div>
                <div style="font-size: 12px; color: #6b7280;">
                    3-Round Performance Summary
                </div>
            </div>

            <div style="background: rgba(102, 126, 234, 0.2); padding: 15px; margin-bottom: 20px; border: 2px solid #667eea; border-radius: 6px;">
                <div style="font-size: 13px; font-weight: 700; color: #e0e6ed; margin-bottom: 12px; text-transform: uppercase;">
                    Overall Statistics
                </div>
                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px; font-size: 11px;">
                    <div>
                        <div style="color: #6b7280;">Total Balls Collected</div>
                        <div style="font-size: 20px; font-weight: 700; color: #667eea;">${totalBalls}/18</div>
                    </div>
                    <div>
                        <div style="color: #6b7280;">Success Rate</div>
                        <div style="font-size: 20px; font-weight: 700; color: #667eea;">${((totalBalls / 18) * 100).toFixed(0)}%</div>
                    </div>
                    <div>
                        <div style="color: #6b7280;">Total Time</div>
                        <div style="font-size: 20px; font-weight: 700; color: #667eea;">${totalTime}s</div>
                    </div>
                    <div>
                        <div style="color: #6b7280;">Avg Time/Ball</div>
                        <div style="font-size: 20px; font-weight: 700; color: #667eea;">${avgTimePerBall}s</div>
                    </div>
                </div>
            </div>

            <div style="margin-bottom: 20px;">
                <div style="font-size: 13px; font-weight: 700; color: #e0e6ed; margin-bottom: 10px; text-transform: uppercase;">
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
                border: 2px solid #667eea;
                background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                color: #fff;
                cursor: pointer;
                text-transform: uppercase;
                letter-spacing: 1px;
                border-radius: 6px;
            ">
                CLOSE
            </button>
        `;

        modal.appendChild(statsPanel);
        document.body.appendChild(modal);

        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                modal.remove();
            }
        });
    }
}
