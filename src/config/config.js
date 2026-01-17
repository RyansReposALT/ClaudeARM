// Configuration file
// This file is gitignored - never commit API keys to version control

export const config = {
    // OpenAI API Configuration
    openai: {
        apiKey: '', // Set via UI input or import from api-keys.js
        model: 'gpt-4',
        temperature: {
            chatgpt: 0.5,
            claude: 0.8
        }
    },

    // Anthropic (Claude) API Configuration
    anthropic: {
        apiKey: '', // Set via UI input
        model: 'claude-sonnet-4-20250514',
        maxTokens: 1024
    },

    // Scene Configuration
    scene: {
        backgroundColor: 0x0a0e1a,
        cameraPosition: { x: 5, y: 8, z: 12 },
        cameraTarget: { x: 0, y: 2, z: 0 },
        orbitControls: {
            dampingFactor: 0.05,
            minDistance: 5,
            maxDistance: 20
        }
    },

    // Robot Configuration
    robot: {
        lowerArmLength: 2.5,
        upperArmLength: 2.2,
        smoothingFactor: 0.08,
        liftHeight: 2.0
    },

    // Game Configuration
    game: {
        ballCount: 6,
        targetCount: 3,
        spawnRadius: {
            min: 2.0,
            max: 4.2
        },
        targetRadius: {
            min: 2.5,
            max: 4.0
        }
    }
};
