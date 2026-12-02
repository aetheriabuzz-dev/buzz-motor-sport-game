// The mile down Harbor Gateway.
//
// The clock is taken from the line at the strip: stop on the line and the car
// is set to run, and driving across it starts the clock. The long straight has
// to be held flat and the harbor gone round before the line comes back, so the
// top end and the wind at the tree are what decide it. The best mile is kept
// with the career, the board at the strip reads it, and the run is settled
// against it on the spot it finishes on.
//
// The line is kept as a flat list of [time, x, z, heading] samples taken ten
// times a second, so the quickest mile is replayed as a ghost beside the car.

import { START } from './dragStrip.js';

// The corners of the harbor the mile is taken round, in order after the line.
const LAP = [
  { x: 180, z: -60 },
  { x: 180, z: 60 },
  { x: -180, z: 60 },
  { x: -180, z: -60 }
];

// How close a corner has to be to count, how long the run can go on before it
// is dropped with nothing settled, and how often the line is written down.
const REACH = 16;
const LIMIT = 150;
const SAMPLE = 0.1;

export class MileRun {
  constructor({ getPlayer, getWind, getLine, onStart, onFinish }) {
    this.getPlayer = getPlayer;
    this.getWind = getWind;
    this.getLine = getLine;
    this.onStart = onStart;
    this.onFinish = onFinish;

    this.state = 'idle';
    this.armed = false;
    this.time = 0;
    this.index = 0;
    this.lastX = 0;

    // The line being driven, the clock at each corner of it, and the gap to the
    // best mile there. The gaps of the run last settled are kept on their own,
    // for the board at the strip.
    this.samples = [];
    this.corners = [];
    this.runGaps = [];
    this.gaps = [];
    this.sampleTimer = 0;
  }

  /// True while the mile is being run, so the clock is up on the screen.
  get busy() {
    return this.state === 'run';
  }

  /// The run is dropped where it stands, with nothing settled.
  drop(player) {
    this.state = 'idle';
    this.armed = false;
    this.time = 0;
    this.index = 0;
    this.samples = [];
    this.corners = [];
    this.runGaps = [];
    this.sampleTimer = 0;

    if (player) player.windPush = 1;
  }

  update(dt, roaming) {
    const player = this.getPlayer();

    if (!roaming) {
      this.drop(player);
      this.lastX = player.position.x;
      return;
    }

    const x = player.position.x;
    const z = player.position.z;
    const speed = Math.abs(player.speed);

    if (this.state === 'idle') {
      // Stood on the line at the strip, the car is set to run the mile, and the
      // crossing of the line under it is what starts the clock.
      if (Math.hypot(x - START.x, z - START.z) < 8 && speed < 1.5) this.armed = true;

      if (this.armed && this.lastX < START.x && x >= START.x
          && speed > 3 && Math.sin(player.heading) > 0.5) {
        this.state = 'run';
        this.armed = false;
        this.time = 0;
        this.index = 0;
        this.samples = [0, x, z, player.heading];
        this.corners = [];
        this.runGaps = [];
        this.sampleTimer = 0;

        // The ghost of the best mile is let off the line with the car.
        if (this.onStart) this.onStart();
      }

      this.lastX = x;
      return;
    }

    this.time += dt;

    // The wind at the tree, read down the long straight.
    const wind = this.getWind ? this.getWind() : null;
    if (wind) player.windPush = wind.topEnd(player.heading);

    // The line is written down as it is driven, so the mile can be replayed.
    this.sampleTimer += dt;
    if (this.sampleTimer >= SAMPLE) {
      this.sampleTimer = 0;
      this.samples.push(this.time, x, z, player.heading);
    }

    // The corners of the harbor, taken in turn, and how far ahead or behind the
    // best mile the car is at each one of them.
    const point = LAP[this.index];
    if (point && Math.hypot(x - point.x, z - point.z) < REACH) {
      this.index += 1;
      this.corners.push(this.time);

      const line = this.getLine ? this.getLine() : null;
      const best = line && line.corners ? line.corners[this.index - 1] : null;
      this.runGaps.push(typeof best === 'number' ? this.time - best : null);
    }

    // The line at the strip again, crossed the same way, settles the mile.
    if (this.index >= LAP.length && this.lastX < START.x && x >= START.x
        && Math.abs(z - START.z) < 14) {
      this.samples.push(this.time, x, z, player.heading);

      const time = this.time;
      const path = this.samples.slice();
      const corners = this.corners.slice();
      const gaps = this.runGaps.slice();

      this.gaps = gaps;
      this.drop(player);
      this.lastX = x;

      if (this.onFinish) this.onFinish({ time, path, corners, gaps });
      return;
    }

    if (this.time > LIMIT) this.drop(player);

    this.lastX = x;
  }
}
