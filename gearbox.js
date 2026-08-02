// gearbox.js
// A small arcade-realistic gearbox: fixed gear ratios, simulated RPM,
// a torque curve per gear (strong low-end, tapering near redline),
// and automatic up/down shifting based on RPM thresholds.

const GEAR_RATIOS = [3.8, 2.4, 1.6, 1.15, 0.9]; // 5 forward gears
const REVERSE_RATIO = 3.2;
const FINAL_DRIVE = 0.11; // scales ratio*rpm down into main.js's speed units

const IDLE_RPM = 900;
const REDLINE_RPM = 7200;
const SHIFT_UP_RPM = 6800;   // shift to next gear at/above this
const SHIFT_DOWN_RPM = 2200; // shift down below this (except gear 1)

// Normalized torque curve: peaks in the mid-range, tapers off near redline,
// and is softer right off idle (no infinite low-end torque).
function torqueFactor(rpm) {
    const t = (rpm - IDLE_RPM) / (REDLINE_RPM - IDLE_RPM); // 0..1
    const clamped = Math.max(0, Math.min(1, t));
    // Peak around 45% of the rev range, tapering both directions.
    const peak = 0.45;
    const spread = 0.55;
    const factor = Math.exp(-((clamped - peak) ** 2) / (2 * spread * spread));
    return 0.35 + 0.65 * factor; // never fully zero, so it still pulls at idle/redline
}

export class Gearbox {
    constructor() {
        this.gear = 1;       // 1..5, or 0 for reverse, -1 unused
        this.rpm = IDLE_RPM;
        this.inReverse = false;
    }

    reset() {
        this.gear = 1;
        this.rpm = IDLE_RPM;
        this.inReverse = false;
    }

    // speed: current car speed (units/frame, can be negative for reverse)
    // throttle: true if accelerating input held, brakeOrReverse: true if S held
    // Returns the driving force to apply to speed this frame.
    update(speed, throttle, brakeOrReverse) {
        const movingForward = speed < -0.001;
        const movingBackward = speed > 0.001;
        const nearStopped = Math.abs(speed) <= 0.001;

        // Decide reverse vs forward gear state
        if (nearStopped && brakeOrReverse && !throttle) {
            this.inReverse = true;
        } else if (nearStopped && throttle) {
            this.inReverse = false;
            this.gear = 1;
        }

        const ratio = this.inReverse ? REVERSE_RATIO : GEAR_RATIOS[this.gear - 1];

        // Simulated RPM from current speed through the current gear ratio.
        const speedMagnitude = Math.abs(speed);
        const targetRpm = IDLE_RPM + (speedMagnitude / FINAL_DRIVE) * (1 / ratio) * 900;
        this.rpm += (Math.min(targetRpm, REDLINE_RPM + 400) - this.rpm) * 0.15;

        // Auto-shifting (forward gears only)
        if (!this.inReverse) {
            if (this.rpm >= SHIFT_UP_RPM && this.gear < GEAR_RATIOS.length && (throttle || movingForward)) {
                this.gear++;
                this.rpm *= GEAR_RATIOS[this.gear - 1] / GEAR_RATIOS[this.gear - 2];
            } else if (this.rpm <= SHIFT_DOWN_RPM && this.gear > 1) {
                this.gear--;
                this.rpm *= GEAR_RATIOS[this.gear - 1] / GEAR_RATIOS[this.gear];
            }
        }

        // Driving force: torque curve scaled by gear ratio (lower gears = more force, less top speed headroom)
        const torque = torqueFactor(this.rpm);
        const gearForceScale = this.inReverse ? REVERSE_RATIO : GEAR_RATIOS[this.gear - 1];
        const baseForce = 0.0135; // tuned so gear 1 feels punchy, top gear feels like it's straining for every mph
        const force = baseForce * torque * (gearForceScale / GEAR_RATIOS[0]) * 2.2;

        return {
            force,
            gearLabel: this.inReverse ? 'R' : String(this.gear),
            rpm: Math.round(this.rpm),
            rpmFraction: Math.max(0, Math.min(1, (this.rpm - IDLE_RPM) / (REDLINE_RPM - IDLE_RPM)))
        };
    }
}