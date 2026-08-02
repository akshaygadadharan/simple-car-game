// ui.js
export class UIManager {
    constructor() {
        this.lapValueEl = document.getElementById('lap-value');
        this.speedValueEl = document.getElementById('speed-value');
        this.diffValueEl = document.getElementById('diff-value');
    }

    updateLap(lap) {
        this.lapValueEl.textContent = lap;
    }

    updateSpeed(speed) {
        // speed is a small per-frame translation value; scale to a readable km/h number
        const kmh = Math.round(Math.abs(speed) * 420);
        this.speedValueEl.textContent = kmh;
    }

    updateDifficulty(diffLabel) {
        this.diffValueEl.textContent = diffLabel.toUpperCase();
    }

    reset() {
        this.updateLap(1);
        this.updateSpeed(0);
    }
}