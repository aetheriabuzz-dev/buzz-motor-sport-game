// One set of intentions out of every device.
//
// The keys, the on-screen pads and anything else that arrives all write into the
// same small state, and the car reads only that state — so nothing is handled
// twice and no control lags behind another.

const GAME_KEYS = new Set([
  'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
  'KeyW', 'KeyA', 'KeyS', 'KeyD',
  'Space', 'ShiftLeft', 'ShiftRight'
]);

export class Input {
  constructor() {
    this.keys = new Set();
    this.touch = { left: false, right: false, gas: false, brake: false, boost: false, drift: false };

    this.onKeyDown = (event) => {
      if (GAME_KEYS.has(event.code)) event.preventDefault();
      this.keys.add(event.code);
    };

    this.onKeyUp = (event) => {
      this.keys.delete(event.code);
    };

    // A key held while the page loses the keyboard never delivers its keyup,
    // so it would stay down for ever.
    this.onBlur = () => {
      this.keys.clear();
      for (const key of Object.keys(this.touch)) this.touch[key] = false;
    };
  }

  attach() {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
  }

  detach() {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
  }

  read() {
    const keys = this.keys;
    const touch = this.touch;

    const left = keys.has('ArrowLeft') || keys.has('KeyA') || touch.left;
    const right = keys.has('ArrowRight') || keys.has('KeyD') || touch.right;
    const gas = keys.has('ArrowUp') || keys.has('KeyW') || touch.gas;
    const brake = keys.has('ArrowDown') || keys.has('KeyS') || touch.brake;
    const boost = keys.has('ShiftLeft') || keys.has('ShiftRight') || touch.boost;
    const handbrake = keys.has('Space') || touch.drift;

    return {
      throttle: gas ? 1 : 0,
      brake: brake ? 1 : 0,
      steer: (right ? 1 : 0) - (left ? 1 : 0),
      boost,
      handbrake
    };
  }
}
