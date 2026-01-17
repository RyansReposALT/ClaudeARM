import { config } from '../config/config.js';

export class AIService {
    constructor(apiKey, mode = 'chatgpt', provider = 'openai') {
        this.apiKey = apiKey;
        this.mode = mode;
        this.provider = provider;
    }

    setMode(mode) {
        this.mode = mode;
    }

    setApiKey(apiKey) {
        this.apiKey = apiKey;
    }

    setProvider(provider) {
        this.provider = provider;
    }

    async getDecision(sceneData) {
        const systemPrompt = this.mode === 'chatgpt'
            ? `You are controlling a robot arm to pick up balls and place them in target zones. Be efficient and direct.`
            : `You are a thoughtful AI controlling a robot arm. Analyze the scene carefully, explain your reasoning, and make strategic decisions. Consider distances, arm positioning, and optimal paths.`;

        const userPrompt = `Current Scene:
Balls available: ${JSON.stringify(sceneData.balls)}
Target zones: ${JSON.stringify(sceneData.targets)}
Arm state: ${JSON.stringify(sceneData.arm)}

${this.mode === 'claude' ? 'Think step by step about the best strategy. Explain your reasoning.' : 'Choose the best ball and target.'}

Respond with JSON:
{
  "reasoning": "your detailed thought process",
  "action": "pick" or "drop",
  "ballId": <id> or null,
  "targetId": <id> or null
}`;

        let response;
        let content;

        if (this.provider === 'anthropic') {
            response = await this.callAnthropicAPI(systemPrompt, userPrompt);
            content = response;
        } else {
            response = await this.callOpenAIAPI(systemPrompt, userPrompt);
            content = response;
        }

        const jsonMatch = content.match(/\{[\s\S]*\}/);
        if (!jsonMatch) {
            throw new Error('Invalid AI response format');
        }

        return JSON.parse(jsonMatch[0]);
    }

    async callOpenAIAPI(systemPrompt, userPrompt) {
        const response = await fetch('https://api.openai.com/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${this.apiKey}`
            },
            body: JSON.stringify({
                model: config.openai.model,
                messages: [
                    { role: 'system', content: systemPrompt },
                    { role: 'user', content: userPrompt }
                ],
                temperature: config.openai.temperature[this.mode]
            })
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(`OpenAI API Error: ${response.status} - ${errorData.error?.message || 'Unknown error'}`);
        }

        const data = await response.json();
        return data.choices[0].message.content;
    }

    async callAnthropicAPI(systemPrompt, userPrompt) {
        const response = await fetch('https://api.anthropic.com/v1/messages', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'x-api-key': this.apiKey,
                'anthropic-version': '2023-06-01',
                'anthropic-dangerous-direct-browser-access': 'true'
            },
            body: JSON.stringify({
                model: config.anthropic.model,
                max_tokens: config.anthropic.maxTokens,
                system: systemPrompt,
                messages: [
                    { role: 'user', content: userPrompt }
                ]
            })
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(`Anthropic API Error: ${response.status} - ${errorData.error?.message || 'Unknown error'}`);
        }

        const data = await response.json();
        return data.content[0].text;
    }
}
