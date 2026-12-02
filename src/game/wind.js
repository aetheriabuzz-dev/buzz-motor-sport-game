// The wind over the city, and what it does to the strip.
//
// It swings slowly round and gusts up and down through the night. Down Harbor
// Gateway a headwind takes a little of the top end out of both cars on the
// line, and a tailwind gives it back; the drag strip reads it at the tree. The
// flag on the strip turns with it and stands out with how hard it is blowing,
// and the tyres readout in the HUD says which way it is blowing.
//
// The compass over the city puts +z to the south and +x to the east, so the
// strip down Harbor Gateway runs east and west.

// How much of its top end a full wind takes away or gives back.
const PUSH = 0.07;

// How fast it swings round, and how long a gust holds before the next one.
const TURN = 0.035;
const GUST = 6;

// One point for every eighth of the turn, from a wind blowing up the map.
const POINTS = ['S', 'SE', 'E', 'NE', 'N', 'NW', 'W', 'SW'];

export class Wind {
  constructor() {
    // The way the air is going, and how hard it is blowing.
    this.direction = Math.random() * Math.PI * 2;
    this.strength = 0.25 + Math.random() * 0.35;

    // Which way it is swinging, what a gust is taking it to, and when the next
    // one is due.
    this.turn = (Math.random() < 0.5 ? -1 : 1) * (0.5 + Math.random());
    this.target = this.strength;
    this.gust = GUST;
  }

  update(dt) {
    if (dt <= 0) return;

    // It swings slowly round, and once in a while it goes the other way.
    if (Math.random() < dt * 0.03) this.turn = -this.turn;

    this.direction += this.turn * TURN * dt;
    this.direction = ((this.direction % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);

    // A gust comes up and dies away again a few seconds at a time.
    this.gust -= dt;
    if (this.gust <= 0) {
      this.gust = GUST + Math.random() * GUST;
      this.target = 0.1 + Math.random() * 0.9;
    }

    this.strength += (this.target - this.strength) * Math.min(1, dt * 0.35);
    this.strength = Math.max(0, Math.min(1, this.strength));
  }

  /// The top end a car heading this way gets out of the air: a headwind takes
  /// a little of it away and a tailwind gives it back.
  topEnd(heading) {
    const along = Math.cos(heading - this.direction);
    return 1 + PUSH * this.strength * along;
  }

  /// Which way it is blowing, as the compass reads it: south is up the map, and
  /// one point round for every eighth of the turn.
  get compass() {
    const index = Math.round(this.direction / (Math.PI / 4)) % 8;
    return POINTS[index];
  }
}
