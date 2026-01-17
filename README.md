# Robot Arm Simulator

A Claude simulator where AI models (OpenAI GPT or Anthropic Claude) compete to pick up balls and place them in target zones.

## Running Locally

### Prerequisites

- A modern web browser (Chrome, Firefox, Safari, or Edge)
- An API key from [OpenAI](https://platform.openai.com/api-keys) or [Anthropic](https://console.anthropic.com/)

### Setup

1. **Clone the repository**
   ```bash
   git clone https://github.com/RyansReposALT/ClaudeARM.git
   cd ClaudeARM
   ```

2. **Start a local server** (required for ES6 modules)
   ```bash
   # Python
   python3 -m http.server 8000

   # Node.js
   npx http-server -p 8000

   # PHP
   php -S localhost:8000
   ```

3. **Open http://localhost:8000 in your browser**

4. **Enter your API key** in the UI and start playing

## Controls

| Action | Control |
|--------|---------|
| Rotate arm base | Arrow Left/Right |
| Extend/retract arm | Arrow Up/Down |
| Rotate camera | Mouse drag |
| Pick up ball | Click on ball |
| Drop ball | Click on target zone |

## Features

- **Manual Control**: Use keyboard and mouse to control the arm
- **AI Modes**: Watch GPT-4 or Claude autonomously control the arm
- **Competition Mode**: 3-round AI vs AI competition with stats

## License

MIT
