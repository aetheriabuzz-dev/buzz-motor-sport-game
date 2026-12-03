// One set of intentions out of every device.
//
// The keys, the on-screen pads, a game pad on the end of a wire and anything else
// that arrives all write into the same small state, and the car reads only that
// state — so nothing is handled twice and no control lags behind another.

const GAME_KEYS = new Set([
  'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
  'KeyW', 'KeyA', 'KeyS', 'KeyD',
  'Space', 'ShiftLeft', 'ShiftRight'
]);

// How far the stick has to be pushed before it reads as a turn, so a stick left a
// little off centre is not felt as the wheel being held over.
const STICK_DEAD = 0.14;

// How far a trigger has to be pulled before it reads as the pedal under it, so a
// finger resting on one is not a foot flat down.
const TRIGGER_DEAD = 0.05;

// Which button on a pad is what, as a browser lists them: A is the handbrake, B the
// bottle, X the horn, Y the lamps, the shoulders are the view and the shutter, and
// Start is the pause. A pad with a different hand on it still steers and drives,
// since the stick and the triggers are the same on every one.
export const PAD_BUTTONS = {
  handbrake: 0,
  boost: 1,
  horn: 2,
  lights: 3,
  view: 4,
  shot: 5,
  pause: 9
};

function held(pad, index) {
  const button = pad.buttons[index];
  return !!button && (button.pressed || (Number(button.value) || 0) > 0.5);
}

export class Input {
  constructor() {
    this.keys = new Set();
    this.touch = { left: false, right: false, gas: false, brake: false, boost: false, drift: false };

    // What the pad reads as: the stick across the car, the two triggers and the
    // two buttons the car is driven with.
    this.pad = { steer: 0, throttle: 0, brake: 0, boost: false, handbrake: false };

    // The buttons that have gone down since the scene last read them, so a horn is
    // one press rather than a sound held on for as long as the button is.
    this.padDown = new Set();
    this.padHeld = new Set();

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

  /// The pad on the end of the wire, read as it stands this frame: the left stick,
  /// both triggers and every button. A pad that is not there reads as nothing at
  /// all, so a keyboard and a thumb are as they are with the wire pulled out.
  pollPad() {
    const pad = this.pad;
    pad.steer = 0;
    pad.throttle = 0;
    pad.brake = 0;
    pad.boost = false;
    pad.handbrake = false;

    this.padDown.clear();

    if (typeof navigator === 'undefined' || !navigator.getGamepads) {
      this.padHeld.clear();
      return;
    }

    let gamepad = null;
    for (const entry of navigator.getGamepads()) {
      if (!entry || !entry.connected) continue;
      gamepad = entry;
      break;
    }

    if (!gamepad) {
      this.padHeld.clear();
      return;
    }

    // The left stick across the car: pushed right steers right, and pushed up is
    // not the throttle, since the stick is the wheel and the triggers the pedals.
    const across = gamepad.axes.length > 0 ? Number(gamepad.axes[0]) || 0 : 0;
    pad.steer = Math.max(-1, Math.min(1, across));

    // Under the fingers: the right trigger is the gas and the left the brake.
    const gas = gamepad.buttons[7] ? Number(gamepad.buttons[7].value) || 0 : 0;
    const foot = gamepad.buttons[6] ? Number(gamepad.buttons[6].value) || 0 : 0;
    pad.throttle = Math.max(0, Math.min(1, gas));
    pad.brake = Math.max(0, Math.min(1, foot));

    pad.handbrake = held(gamepad, PAD_BUTTONS.handbrake);
    pad.boost = held(gamepad, PAD_BUTTONS.boost);

    // A button that has just gone down is read once by the scene, so the horn and
    // the lamps are a press rather than a sound held on.
    const round = new Set();
    for (const index of Object.values(PAD_BUTTONS)) {
      if (!held(gamepad, index)) continue;
      round.add(index);
      if (!this.padHeld.has(index)) this.padDown.add(index);
    }
    this.padHeld = round;
  }

  /// The buttons on the pad that have gone down since they were last read, as the
  /// browser numbers them: one press is read once by the scene, not once a frame.
  padPressed() {
    const pressed = this.padDown;
    this.padDown = new Set();
    return pressed;
  }

  read() {
    this.pollPad();

    const pad = this.pad;
    const keys = this.keys;
    const touch = this.touch;

    const left = keys.has('ArrowLeft') || keys.has('KeyA') || touch.left;
    const right = keys.has('ArrowRight') || keys.has('KeyD') || touch.right;
    const gas = keys.has('ArrowUp') || keys.has('KeyW') || touch.gas;
    const brake = keys.has('ArrowDown') || keys.has('KeyS') || touch.brake;
    const boost = keys.has('ShiftLeft') || keys.has('ShiftRight') || touch.boost
      || pad.boost;
    const handbrake = keys.has('Space') || touch.drift || pad.handbrake;

    // The wheel is turned as far as the stick is pushed and the pedals are down as
    // far as the triggers are pulled, so a pad drives the car gently; a key or a
    // thumb holds it right over and flat.
    const stick = Math.abs(pad.steer) > STICK_DEAD ? pad.steer : 0;
    const throttle = gas ? 1 : pad.throttle > TRIGGER_DEAD ? pad.throttle : 0;
    const foot = brake ? 1 : pad.brake > TRIGGER_DEAD ? pad.brake : 0;

    return {
      throttle,
      brake: foot,
      steer: right ? 1 : left ? -1 : stick,
      boost,
      handbrake
    };
  }
}
