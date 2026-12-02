// The queue of street cars at the strip.
//
// Two civilians line up in the lane the player is not in and run the quarter
// mile ahead of them: the quicker of the two takes the run and pulls off down
// the shut-down road, the beaten one is pulled up on the line, and the next pair
// roll up behind them. Nothing is staked and nothing is paid, and their clocks
// go up on the board under the tower, so a run can be watched from the line
// before one is made.

import { Car } from './car.js';
import { START, FINISH } from './dragStrip.js';
import { disposeSceneGraph } from '../scene.js';

// The lane the pair line up in, and where each of them sits on the line.
const LANE = 4.4;
const LINE = [START.x + 1, START.x - 1.6];

// How long the pair sit on the line before the tree, and how long it counts
// down before the green drops.
const TREE_ON = 1.5;
const TREE = 1.1;

// Where the winner turns off the strip, down the shut-down road past the line,
// and how long it takes to pull off and be taken away.
const PULL_OFF = { x: FINISH.x + 46, z: START.z - 9 };
const PULL = 3.2;

// How long each of the pair waits after the green before it leaves the line, so
// the two of them do not run the same race.
const LEAVE = [0.06, 0.26];

// Who takes the line, a pair of them at a time, and what they run down it.
const QUEUE = [
  {
    name: 'Lil Ray', style: 'lowrider', color: 0x2f6f8a, accent: 0xffd166,
    topSpeed: 50, accel: 12.4, grip: 9, brake: 26, leave: LEAVE[0]
  },
  {
    name: 'Scooter', style: 'coupe', color: 0x8a4a2f, accent: 0xfff0c0,
    topSpeed: 48, accel: 11.8, grip: 8.4, brake: 25, leave: LEAVE[1]
  },
  {
    name: 'Deuce', style: 'gt', color: 0x2f7a4a, accent: 0xffd166,
    topSpeed: 54, accel: 13.2, grip: 10.4, brake: 30, leave: LEAVE[0]
  },
  {
    name: 'Tiny', style: 'muscle', color: 0x5a5a66, accent: 0xff8f5a,
    topSpeed: 52, accel: 14.2, grip: 9.6, brake: 29, leave: LEAVE[1]
  },
  {
    name: 'Suki', style: 'jdm', color: 0x8a2f4a, accent: 0xfff0c0,
    topSpeed: 49, accel: 12.6, grip: 12.4, brake: 31, leave: LEAVE[0]
  },
  {
    name: 'Courtney', style: 'hyper', color: 0x2f2f7a, accent: 0x7fd8ff,
    topSpeed: 57, accel: 15, grip: 11.2, brake: 33, leave: LEAVE[1]
  }
];

export class StagingQueue {
  constructor({ scene, colliders, limit, surface, getPlayer, getStripBusy, onRun }) {
    this.scene = scene;
    this.colliders = colliders;
    this.limit = limit;
    this.surface = surface;
    this.getPlayer = getPlayer;
    this.getStripBusy = getStripBusy;
    this.onRun = onRun;

    // What the pair are doing: off the strip, on the line, under the tree,
    // running the quarter mile, or pulling off down the shut-down road.
    this.state = 'off';
    this.timer = 0;
    this.turn = 0;

    this.pair = [];
    this.winner = 0;
  }

  /// True while the pair have the strip, so the player's own line waits until
  /// they are through it and off down the shut-down road.
  get busy() {
    return this.state === 'tree' || this.state === 'run';
  }

  /// Runs the pair down the strip and clears it again. The lane has to be clear
  /// for the player's own run, and there are no street cars out in a race.
  update(dt, player, roaming) {
    if (!roaming || (this.getStripBusy && this.getStripBusy())) {
      this.clear();
      return;
    }

    if (this.state === 'off') {
      this.sit();
    }

    this.timer += dt;

    // The pair sit on the line, and the tree drops when its count is through.
    if (this.state === 'line') {
      this.hold(dt);

      if (this.timer > TREE_ON) {
        this.state = 'tree';
        this.timer = 0;
      }

      return;
    }

    // The tree counts down and the green drops, which starts the run.
    if (this.state === 'tree') {
      this.hold(dt);

      if (this.timer > TREE) {
        this.state = 'run';
        this.timer = 0;
      }

      return;
    }

    // The run: each of them leaves a moment after the green, so the pair do not
    // run the same race, and each clock is stopped as it comes through the line.
    if (this.state === 'run') {
      this.drive(dt);
      return;
    }

    // The winner pulls off down the shut-down road while the beaten one is
    // pulled up, and the strip is quiet again until the next pair line up.
    if (this.state === 'pull') {
      this.pullOff(dt);

      if (this.timer > PULL) {
        this.clear();
      }
    }
  }

  /// The next pair of street cars come up to the line, staggered so both of
  /// them are read from the start line.
  sit() {
    this.clearPair();

    for (let index = 0; index < LINE.length; index += 1) {
      const entry = QUEUE[(this.turn + index) % QUEUE.length];

      const car = new Car({
        style: entry.style,
        color: entry.color,
        accent: entry.accent,
        stats: {
          topSpeed: entry.topSpeed,
          accel: entry.accel,
          grip: entry.grip,
          brake: entry.brake,
          handling: 1,
          nitroTime: 2
        },
        colliders: this.colliders,
        limit: this.limit,
        surface: this.surface
      });

      car.reset(LINE[index], START.z + LANE, Math.PI / 2);
      this.scene.add(car.group);

      this.pair.push({
        car,
        name: entry.name,
        leave: entry.leave,
        time: null
      });
    }

    this.state = 'line';
    this.timer = 0;
  }

  /// Standing on the line: neither of them is going anywhere until the green.
  hold(dt) {
    for (const entry of this.pair) {
      entry.car.update(dt, { throttle: 0, brake: 0, steer: 0 });
    }
  }

  /// Down the quarter mile, straight off the line towards the finish.
  drive(dt) {
    for (const entry of this.pair) {
      if (entry.time === null && entry.car.position.x > FINISH.x) {
        entry.time = this.timer;
      }

      const control = this.timer < entry.leave
        ? { throttle: 0, brake: 0, steer: 0 }
        : this.aim(entry.car, FINISH.x + 60, START.z + LANE, 1);

      entry.car.update(dt, control);
    }

    // Both lanes are through the line, or one of them never got there.
    if (this.timer > 26 || this.pair.every((entry) => entry.time !== null)) {
      this.settle();
    }
  }

  /// The pair are settled: the quicker of them took the run, and its clock and
  /// the car that ran it go up on the board under the tower.
  settle() {
    const times = this.pair.map((entry) => entry.time);

    let winner = 0;
    if (typeof times[1] === 'number'
        && (typeof times[0] !== 'number' || times[1] < times[0])) {
      winner = 1;
    }

    this.winner = winner;

    if (this.onRun) {
      for (const index of [winner, 1 - winner]) {
        const entry = this.pair[index];
        if (typeof entry.time !== 'number') continue;

        this.onRun({ time: entry.time, car: entry.name });
      }
    }

    this.turn = (this.turn + LINE.length) % QUEUE.length;
    this.state = 'pull';
    this.timer = 0;
  }

  /// The winner turns off down the shut-down road and the beaten one is pulled
  /// up on the line behind it.
  pullOff(dt) {
    this.pair.forEach((entry, index) => {
      const control = index === this.winner
        ? this.aim(entry.car, PULL_OFF.x, PULL_OFF.z, 0.4)
        : { throttle: 0, brake: 1, steer: 0 };

      entry.car.update(dt, control);
    });
  }

  /// Steers one of them towards a point on the road with the throttle in.
  aim(car, x, z, throttle) {
    const dx = x - car.position.x;
    const dz = z - car.position.z;

    let difference = Math.atan2(dx, dz) - car.heading;
    difference = Math.atan2(Math.sin(difference), Math.cos(difference));

    return {
      throttle,
      brake: 0,
      steer: Math.max(-1, Math.min(1, difference * 2.2)),
      boost: false,
      handbrake: false
    };
  }

  /// The pair are taken off the strip: a race is being lined up, or the city is
  /// not being driven at all, so the lane is left clear.
  clear() {
    this.clearPair();
    this.state = 'off';
    this.timer = 0;
  }

  clearPair() {
    for (const entry of this.pair) {
      this.scene.remove(entry.car.group);
      disposeSceneGraph(entry.car.group);
    }

    this.pair.length = 0;
    this.winner = 0;
  }

  dispose() {
    this.clear();
  }
}
