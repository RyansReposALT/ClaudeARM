import { App } from './src/App.js';

// Initialize the application
console.log('Starting Robot Arm Simulator...');
try {
    const app = new App();
    console.log('Application initialized successfully');
} catch (error) {
    console.error('Error initializing application:', error);
}
