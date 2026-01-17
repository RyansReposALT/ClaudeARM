export class InputController {
    constructor() {
        this.keys = {
            ArrowLeft: false,
            ArrowRight: false,
            ArrowUp: false,
            ArrowDown: false,
            Space: false
        };
        this.setupListeners();
    }

    setupListeners() {
        window.addEventListener('keydown', (event) => {
            if (event.code in this.keys) {
                event.preventDefault();
                this.keys[event.code] = true;
            }
        });

        window.addEventListener('keyup', (event) => {
            if (event.code in this.keys) {
                event.preventDefault();
                this.keys[event.code] = false;
            }
        });
    }

    isKeyPressed(key) {
        return this.keys[key];
    }

    getKeys() {
        return this.keys;
    }
}
