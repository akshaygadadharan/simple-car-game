// input.js — tracks WASD key state
export const keys = { w: false, a: false, s: false, d: false };

const keyMap = {
    KeyW: 'w', ArrowUp: 'w',
    KeyA: 'a', ArrowLeft: 'a',
    KeyS: 's', ArrowDown: 's',
    KeyD: 'd', ArrowRight: 'd'
};

window.addEventListener('keydown', (e) => {
    const k = keyMap[e.code];
    if (k) keys[k] = true;
});

window.addEventListener('keyup', (e) => {
    const k = keyMap[e.code];
    if (k) keys[k] = false;
});

// Reset all keys (used on restart so a held key doesn't carry over)
export function resetKeys() {
    keys.w = false;
    keys.a = false;
    keys.s = false;
    keys.d = false;
}