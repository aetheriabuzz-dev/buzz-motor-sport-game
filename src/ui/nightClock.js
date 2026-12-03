// The clock of the night beside the corner map: the hour the city is at, read on
// a small dial whose hand is in gold.
//
// The hour comes from the sky the weather cycle is showing rather than from a
// clock of the day: the sunset the night begins at is eight at night and the
// morning it comes round to is six, so the hand sweeps ten hours of the night
// across the face. Each time the hand passes a whole hour the bell is struck, and
// an hour that passed while the clock was away is not struck when it comes back,
// so one night is never rung twice. Nothing here reads the week, and the daybook
// and the calendar are left as they are.

// The hour the night begins at, and how many hours it runs for, so the hand is
// read off a twelve-hour face from the sunset through to the morning.
const SUNSET_HOUR = 20;
const NIGHT_HOURS = 10;
const FACE_HOURS = 12;

export class NightClock {
  constructor({ onHour } = {}) {
    const hud = document.getElementById('hud');

    this.onHour = onHour ?? null;

    this.el = document.createElement('div');
    this.el.className = 'bm-nightclock';
    this.el.setAttribute('aria-label', 'The clock of the night');
    this.el.style.display = 'none';

    // The twelve hours marked round the face, faint gold under the hand.
    const face = document.createElement('div');
    face.className = 'bm-nightclock-face';
    this.el.appendChild(face);

    this.hand = document.createElement('div');
    this.hand.className = 'bm-nightclock-hand';
    this.el.appendChild(this.hand);

    const hub = document.createElement('div');
    hub.className = 'bm-nightclock-hub';
    this.el.appendChild(hub);

    this.shown = false;
    this.angle = -1;

    // The whole hour the hand is at, or null while the clock is away: the hour
    // it comes back to is taken as it stands rather than struck.
    this.hour = null;

    hud.appendChild(this.el);
  }

  /// The clock of the night: `through` is how far through the night the sky is,
  /// from 0 at the sunset to 1 at the morning, or null while the clock is away.
  /// `darkness` is how much of the night is in, 0 through the sunset and 1 once
  /// it is dark, so the bell struck is soft at the sunset and louder after it.
  update(through, darkness = 0) {
    if (through === null || through === undefined) {
      this.hide();
      return;
    }

    // The hand sweeps a twelve-hour face, so eight at night is where the
    // sunset stands and the morning comes round to six.
    const hour = (SUNSET_HOUR + through * NIGHT_HOURS) % FACE_HOURS;
    const angle = hour * (360 / FACE_HOURS);

    if (Math.abs(angle - this.angle) > 0.05) {
      this.angle = angle;
      this.hand.style.transform = `translateX(-50%) rotate(${angle}deg)`;
    }

    // The whole hour it is at over the night, so the bell is struck as the hand
    // passes one and never twice for the same hour.
    const whole = Math.floor(SUNSET_HOUR + through * NIGHT_HOURS) % 24;

    if (this.hour === null) {
      this.hour = whole;
    } else if (whole !== this.hour) {
      this.hour = whole;

      // Soft through the sunset and louder once the night is in.
      const level = 0.35 + Math.max(0, Math.min(1, darkness)) * 0.65;
      if (this.onHour) this.onHour(level);
    }

    if (!this.shown) {
      this.shown = true;
      this.el.style.display = '';
    }
  }

  hide() {
    // An hour that passed while the clock was away is not struck when it comes
    // back, so the hour it is at is taken again as it stands.
    this.hour = null;

    if (!this.shown) return;

    this.shown = false;
    this.el.style.display = 'none';
  }

  dispose() {
    this.el.remove();
  }
}
