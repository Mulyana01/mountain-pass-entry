// input.js — keyboard turns. One keypress is one turn: move/attack
// with WASD or arrows, spend gear with F/P/R, brace with Space,
// read the pass map with M, start a new seeded run with N.

const MOVES = {
  ArrowUp: [0, -1], KeyW: [0, -1],
  ArrowDown: [0, 1], KeyS: [0, 1],
  ArrowLeft: [-1, 0], KeyA: [-1, 0],
  ArrowRight: [1, 0], KeyD: [1, 0],
  KeyQ: [-1, -1], KeyE: [1, -1], KeyZ: [-1, 1], KeyC: [1, 1],
};

export function bindKeys(onAction) {
  window.addEventListener('keydown', (event) => {
    const code = event.code;
    if (MOVES[code]) {
      event.preventDefault();
      onAction({ type: 'move', dx: MOVES[code][0], dy: MOVES[code][1] });
    } else if (code === 'Space') {
      event.preventDefault();
      onAction({ type: 'gear', id: 'brace' });
    } else if (code === 'KeyF') onAction({ type: 'gear', id: 'flare' });
    else if (code === 'KeyP') onAction({ type: 'gear', id: 'piton' });
    else if (code === 'KeyR') onAction({ type: 'gear', id: 'ration' });
    else if (code === 'KeyM' || code === 'Tab') {
      event.preventDefault();
      onAction({ type: 'map' });
    } else if (code === 'KeyN' || code === 'Enter') onAction({ type: 'new' });
  });
}
