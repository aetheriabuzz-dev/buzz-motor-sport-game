// One car: the arcade physics that moves it and the model that shows it.
//
// There is no physics engine here. A car keeps a heading and a velocity in the
// ground plane: the throttle pushes along the heading, the steering turns the
// heading, and tyres that bleed sideways speed slowly are what turns a slide into
// a drift instead of a spin.

import * as THREE from 'three';
import { buildCar, createGlowMesh, applyKit, applyDecals, applySponsor, applyLivery } from './carModel.js';

const clamp = (value, low, high) => Math.max(low, Math.min(high, value));

// How long the vapour hangs off the nose, and how long the flash out of the
// pipes is on for.
const PURGE_TIME = 1.1;
const POP_TIME = 0.14;

// A flash of the headlights is two goes of the lamps.
const FLASH_TIME = 0.5;

// How hard the ground pulls a car back down out of the air, in metres a second.
const GRAVITY = 22;

// What the tank drinks as it is driven — a steady burn, a little more on the
// throttle and a lot more on the bottle — and how fast a set of tyres goes off
// while the car is slid.
const BURN = 0.0022;
const BURN_THROTTLE = 0.0016;
const BURN_BOOST = 0.0075;
const WEAR = 0.005;

// The pyrometer on the rear set: what it reads in the cold air of the morning
// and what it reads at with the rubber boiling, both taken from the heat the
// tyres have in them. A set past the boil has been cooked by a long burnout.
const AMBIENT = 22;
const BOILING = 120;

/// What the pyrometer reads off a rear set with `heat` in the tyres, from cold up
/// to a set boiling: a number to sit beside cold, warm and hot.
export function tyreTemp(heat) {
  const warm = clamp(Number(heat) || 0, 0, 1);
  return Math.round(AMBIENT + warm * (BOILING - AMBIENT));
}

// A set hotter than this has been cooked by a long burnout: the pass it is taken
// out on is marked down before anything else is tried.
export const TYRE_BOIL = 0.88;

// How much grime the paint takes on for every metre it is driven, and the grey
// it goes as it does.
const GRIME = 0.00028;
const DUST = new THREE.Color(0x9a8d80);

// A hard launch from a standstill picks the front wheels up off the road: how
// far the nose comes up, how fast it rises and settles, how quick the car has
// to be going for it to come back down, and how long it lasts at the most.
const WHEELIE_PITCH = 0.34;
const WHEELIE_RISE = 3.4;
const WHEELIE_FALL = 3;
const WHEELIE_SPEED = 9;
const WHEELIE_TIME = 2;
const WHEELIE_COOL = 1.5;

// A wheelie bar on the back: how much of the lift each of its levels takes off
// the nose, how high the nose has to come up for a car with no bar on it to come
// down on its bumper, and how long the drive is out of it after such a landing.
const WHEELIE_BAR = 0.15;
const WHEELIE_SLAM = 0.92;
const SLAM_TIME = 0.55;

// How far the front end comes up on the hydraulics pumped in a box at the drift
// lot, where a car is stood still of a night.
const HOP_PITCH = 0.26;

export class Car {
  constructor({
    style,
    color,
    accent,
    stats,
    colliders = [],
    limit = 224,
    siren = false,
    glow = null,
    kit = null,
    decals = null,
    livery = null,
    surface = { grip: 1, brake: 1, lights: false, wet: 0 }
  }) {
    const model = buildCar({ style, color, accent, siren, glow, kit, decals, livery });
    this.group = model.group;
    this.body = model.body;
    this.wheels = model.wheels;

    // Where the back axle is: a launch turns the car about it, so the shell
    // and the front wheels come up off the road together.
    this.wheelY = this.wheels.length > 0 ? this.wheels[0].steer.position.y : 0.36;
    this.rearAxle = 0;
    this.wheelBase = [];

    for (const wheel of this.wheels) {
      this.wheelBase.push({
        x: wheel.steer.position.x,
        y: wheel.steer.position.y,
        z: wheel.steer.position.z
      });
      if (!wheel.front) this.rearAxle = wheel.steer.position.z;
    }

    // How far into a wheelie the car is, how long it has been up for, how high
    // the nose has come up in it, and how long the drive has been out of the
    // car since it came down on its bumper with no wheelie bar on the back.
    this.wheelie = 0;
    this.wheelieTime = 0;
    this.wheelieCool = 0;
    this.wheelieHigh = 0;

    // How far the front end is up on the hydraulics, pumped where the car is
    // stood in the box at the drift lot: it comes up off the road on every pump
    // and settles back down as they are let off.
    this.hop = 0;
    this.slam = 0;

    // How warm the tyres are from being worked, how hot the motor is for it, and
    // how long the car has been parked for.
    this.tyresHeat = 0;
    this.engineHeat = 0;
    this.parked = 0;

    // The bite the tyres have off the line: a cold set spins up, a warm one
    // grips, and it comes round again once the car has turned.
    this.traction = 1;
    this.flames = model.flames;
    this.beams = model.beams;
    this.siren = model.siren;
    this.dents = model.dents;
    this.kit = model.kit;
    this.decals = model.decals;
    this.sponsor = model.sponsor;
    this.livery = model.livery;

    // What the car is driving on, shared with every other car and moved by the
    // weather: a wet road takes grip and brakes away from all of them.
    this.surface = surface;

    this.paint = model.paint;
    this.trim = model.trim;
    this.glowMesh = model.glowMesh;
    this.width = model.width;
    this.length = model.length;

    this.stats = { ...stats };

    // The wind in its nose: a headwind takes a little of the top end away and
    // a tailwind gives it back. A car out on the street is out of the wind.
    this.windPush = 1;

    this.colliders = colliders;
    this.limit = limit;

    this.position = new THREE.Vector3();
    this.heading = 0;
    this.vx = 0;
    this.vz = 0;
    // The air off a ramp: how fast it is going up, and how high it is off the
    // road. A car driving on the road has both at nothing.
    this.vy = 0;
    // What is in the tank and what is left of the tyres, from nothing to full.
    this.fuel = 1;
    this.tyres = 1;

    // A tank of 100 octane from the pumps, for one pass: the motor pulls
    // harder off the line and a little more at the top end for it, and the tank
    // burns through faster down the stretch.
    this.raceFuel = false;
    // The road grime on the paint, and the paint as it came out of the shop.
    this.grime = 0;
    this.grimeShown = 0;
    this.paintBase = model.paint.color.clone();
    this.trimBase = model.trim.color.clone();
    // The jerry can in the boot: none, a full one, or an empty one the pumps
    // swap for a full one the next time the tank is filled.
    this.can = 'none';

    // A spare set carried in the boot, for a tyre that lets go on a pass.
    this.spare = false;
    this.speed = 0;
    this.lateral = 0;
    this.nitro = 1;
    this.boosting = false;
    this.impact = 0;
    this.spin = 0;
    this.roll = 0;
    this.pitch = 0;

    // The show it makes when it is worked: the vapour off the nose and the
    // flash out of the pipes.
    this.purgeGroup = model.purge;
    this.purgeMaterial = model.purgeMaterial;
    this.pops = model.pops;
    this.popMaterial = model.popMaterial;
    this.headlightMaterial = model.headlight;
    this.lightFlash = 0;

    // The chute on the back of it, packed away until a fast pass pulls it out.
    this.chute = model.chute;
    this.chuteOpen = false;

    // A wrecked engine misses under the car; the smoke off it is left in the
    // street, where the wind takes it, rather than kept on the car.
    this.missing = false;
    this.missNext = 1.5 + Math.random() * 2;
    this.missLeft = 0;

    this.boostTime = 0;
    this.purge = 0;
    this.popTime = 0;
    this.throttle = 0;
    this.crack = false;
    this.purgeStarted = false;
  }

  applyStats(stats) {
    this.stats = { ...stats };
  }

  /// Repaints the car where it stands: the body, the stripes and rims, and the
  /// underglow. The paint bay shows the change on this very car.
  setPaint({ color, accent, glow } = {}) {
    if (typeof color === 'number') this.paintBase.setHex(color);
    if (typeof accent === 'number') this.trimBase.setHex(accent);

    this.applyFinish();
    this.setGlow(typeof glow === 'number' ? glow : null);

    // The livery's second colour is mixed off the trim, so it is mixed again
    // when the car is painted again in the paint bay.
    if (typeof accent === 'number' && this.livery) {
      applyLivery(this.livery, this.livery.livery ?? {}, accent);
    }
  }

  /// The body kit on the car: the panels the paint bay bolted on, shown or
  /// taken off where it stands.
  setKit(kit) {
    applyKit(this.kit, kit ?? {});
  }

  /// The headlights go twice: the flash the player shows at somebody.
  flashLights() {
    this.lightFlash = FLASH_TIME;
  }

  /// The chute is pulled out on the back of the car, or packed away again.
  setChute(open) {
    this.chuteOpen = !!open;
    if (this.chute) this.chute.visible = this.chuteOpen;
  }

  /// The plate on the back and the line across the windscreen, painted on
  /// where the car stands.
  setDecals(decals) {
    applyDecals(this.decals, decals ?? {});
  }

  /// The livery on the car: the second colour across the body, the stripe down
  /// the doors and the racing number on them, painted on where it stands.
  setLivery(livery) {
    applyLivery(this.livery, livery ?? {});
  }

  /// The sticker of the firm that sponsors the car, on each of its doors, or the
  /// doors cleaned off again when there is no firm on it.
  setSponsor(sponsor) {
    applySponsor(this.sponsor, sponsor ?? null);
  }

  /// The front end is up on the hydraulics pumped where the car is stood in the
  /// box at the drift lot, and comes back down as they are let off.
  setHop(level) {
    this.hop = clamp(level, 0, 1);
  }

  /// The tank, from empty to full, and a set of tyres, from worn out to fresh:
  /// both are put on at the pumps on the strip.
  setFuel(level) {
    this.fuel = clamp(level, 0, 1);
  }

  setTyres(level) {
    this.tyres = clamp(level, 0, 1);
  }

  /// A night in a room at the motel off the strip: the motor and the rear set
  /// are left cold, so the car goes back out cooler than it came in.
  rest() {
    this.engineHeat = 0;
    this.tyresHeat = 0;
    this.parked = 0;
  }

  /// The jerry can in the boot: 'none', a 'full' one, or an 'empty' one that
  /// the pumps swap for a full one the next time the tank is filled.
  setCan(state) {
    this.can = state === 'full' || state === 'empty' ? state : 'none';
  }

  /// The finish on the paint: the dents dulling it and the road grime greying
  /// it, over the colour it was painted.
  applyFinish() {
    if (!this.paint || !this.paintBase) return;

    const damage = this.damage ?? 0;
    const grime = this.grime ?? 0;

    this.paint.color.copy(this.paintBase).lerp(DUST, grime * 0.55);
    this.trim.color.copy(this.trimBase).lerp(DUST, grime * 0.6);

    this.paint.roughness = 0.32 + damage * 0.45 + grime * 0.3;
    this.paint.metalness = Math.max(0, 0.55 - damage * 0.35 - grime * 0.2);
  }

  /// The grime on the paint, from none to caked on: the wash takes it off, and
  /// only the miles put it back.
  setGrime(level) {
    this.grime = clamp(level, 0, 1);
    this.grimeShown = this.grime;
    this.applyFinish();
  }

  /// The dents in the panels, worn where they can be seen, and the paint gone
  /// dull over them.
  setDamage(value) {
    const damage = Math.max(0, Math.min(1, value));
    this.damage = damage;

    this.applyFinish();

    const count = this.dents ? this.dents.length : 0;
    for (let i = 0; i < count; i += 1) {
      const dent = this.dents[i];
      const shown = damage * count - i;
      dent.visible = shown > 0;
      if (!dent.visible) continue;

      const grow = 0.6 + Math.min(1, shown) * 0.5;
      const base = dent.userData.base;
      dent.scale.set(base.x * grow, base.y * grow, base.z * grow);
    }
  }

  setGlow(color) {
    if (this.glowMesh) {
      this.group.remove(this.glowMesh);
      this.glowMesh.geometry.dispose();
      if (this.glowMesh.material.map) this.glowMesh.material.map.dispose();
      this.glowMesh.material.dispose();
      this.glowMesh = null;
    }

    if (color === null || color === undefined) return;

    this.glowMesh = createGlowMesh(color, this.width, this.length);
    this.group.add(this.glowMesh);
  }

  reset(x, z, heading) {
    this.position.set(x, 0, z);
    this.heading = heading;
    this.vx = 0;
    this.vz = 0;
    this.vy = 0;
    this.wheelie = 0;
    this.wheelieTime = 0;
    this.wheelieHigh = 0;
    this.hop = 0;
    this.slam = 0;
    this.tyresHeat = 0;
    this.engineHeat = 0;
    this.parked = 0;
    this.traction = 1;
    this.speed = 0;
    this.lateral = 0;
    this.nitro = 1;
    this.windPush = 1;
    // A car put back on the road starts on pump fuel, not on a tank of 100.
    this.raceFuel = false;
    this.impact = 0;
    this.roll = 0;
    this.pitch = 0;
    this.boosting = false;
    this.setChute(false);
    this.sync();
  }

  update(dt, control = {}) {
    const throttle = control.throttle ?? 0;
    const brake = control.brake ?? 0;
    const steer = control.steer ?? 0;
    const handbrake = !!control.handbrake;

    // Off the ground the wheels have nothing to push against: the throttle and
    // the brakes do nothing up there, and only a little of the steering.
    const airborne = this.position.y > 0.05;

    this.boosting = !!control.boost && this.nitro > 0.01;
    if (this.boosting) {
      this.nitro = Math.max(0, this.nitro - dt / (this.stats.nitroTime ?? 2));
    } else {
      this.nitro = Math.min(1, this.nitro + dt * 0.045);
    }

    // The bottle shut off after a long pull leaves a cloud of vapour off the
    // nose, and lifting off the throttle at revs cracks the exhaust. Both are
    // heard as well as seen, so the car tells on itself.
    this.crack = false;
    this.purgeStarted = false;

    if (this.boosting) {
      this.boostTime += dt;
    } else {
      if (this.boostTime > 1) {
        this.purge = PURGE_TIME;
        this.purgeStarted = true;
      }
      this.boostTime = 0;
    }

    const revs = Math.abs(this.speed) / Math.max(1, this.stats.topSpeed);

    // The tank drains as it is driven: a steady burn, a little more with the
    // throttle down and a lot more on the bottle. A bigger tank in it takes
    // that much longer to empty, and a tank of race fuel burns through faster.
    const tank = Math.max(1, this.stats.tank ?? 1);
    const race = this.raceFuel ? 1.7 : 1;
    this.fuel = Math.max(0, this.fuel - dt
      * (BURN + BURN_THROTTLE * throttle + (this.boosting ? BURN_BOOST : 0))
      * race / tank);

    if (this.throttle > 0.5 && throttle < 0.2 && revs > 0.5) {
      this.popTime = POP_TIME;
      this.crack = true;
    }
    this.throttle = throttle;

    // A wrecked engine starts to miss: the pull drops out for a moment at a
    // time, and it is heard missing as well as felt.
    this.missing = false;

    if ((this.damage ?? 0) > 0.75) {
      this.missNext -= dt;

      if (this.missNext <= 0) {
        this.missLeft = 0.24 + Math.random() * 0.22;
        this.missNext = 1.1 + Math.random() * 1.6;
      }

      if (this.missLeft > 0) {
        this.missLeft -= dt;
        this.missing = true;
      }
    }

    // A car that came down on its bumper off the line has nothing in the drive
    // for a moment, which is a moment of the run gone before it has got going.
    if (this.slam > 0) this.slam = Math.max(0, this.slam - dt);

    let sin = Math.sin(this.heading);
    let cos = Math.cos(this.heading);
    let forwardSpeed = this.vx * sin + this.vz * cos;
    let sideSpeed = this.vx * cos - this.vz * sin;

    // A tank of 100 octane in it gives a little more top end down the stretch
    // and more pull off the line, for the pass it is filled for.
    const octane = this.raceFuel ? 1 : 0;
    const top = this.stats.topSpeed * (this.boosting ? 1.22 : 1) * this.windPush
      * (1 + 0.03 * octane);
    const power = this.stats.accel * (this.boosting ? 1.9 : 1)
      * (1 + 0.18 * octane);

    // Cold rubber spins up where warm rubber grips: the bite the tyres have off
    // the line is what the strip puts under it at the green.
    const pull = airborne || this.fuel <= 0.001 || this.slam > 0
      ? 0
      : this.missing ? throttle * 0.12 : throttle * this.traction;

    if (pull > 0) {
      // The last stretch of the top end arrives slowly, which is what makes a
      // fast car feel fast and a slow car feel like it has a ceiling.
      const room = Math.max(0, 1 - Math.max(0, forwardSpeed) / top);
      forwardSpeed += power * pull * dt * (0.22 + 0.78 * room);
    }

    const stopping = airborne ? 0 : (this.surface.brake ?? 1);
    if (brake > 0) {
      if (forwardSpeed > 0.5) forwardSpeed -= this.stats.brake * brake * stopping * dt;
      else forwardSpeed = Math.max(-14, forwardSpeed - power * 0.5 * brake * stopping * dt);
    }

    if (pull <= 0.01 && brake === 0) {
      const coast = (airborne ? 0.6 : 6) * dt;
      forwardSpeed -= Math.sign(forwardSpeed) * Math.min(Math.abs(forwardSpeed), coast);
    }

    // The chute out on the back is dragged behind a car that came through the
    // line fast: it holds the car back hard down the shut-down road, and folds
    // away again once the car has slowed.
    if (this.chuteOpen) {
      if (Math.abs(forwardSpeed) < 3) {
        this.setChute(false);
      } else {
        forwardSpeed *= Math.max(0, 1 - dt * 1.6);
      }
    }

    forwardSpeed -= forwardSpeed * 0.05 * dt;

    const speedAbs = Math.abs(forwardSpeed);

    // Tyres are worked warm: sliding, launching and hard braking heat them, and
    // they cool back down once the car has been standing for a few seconds.
    if (speedAbs < 1.5 && throttle === 0) this.parked += dt;
    else this.parked = 0;

    const sliding = handbrake || Math.abs(sideSpeed) > 4;
    const hammering = brake > 0.5 && speedAbs > 12;
    const launching = throttle > 0.5 && speedAbs < 8;

    if (sliding || hammering || launching) {
      this.tyresHeat = Math.min(1, this.tyresHeat + dt * 0.18);
      this.engineHeat = Math.min(1, this.engineHeat + dt * 0.12);
      this.parked = 0;
    } else if (this.parked > 3) {
      this.tyresHeat = Math.max(0, this.tyresHeat - dt * 0.06);
      this.engineHeat = Math.max(0, this.engineHeat - dt * 0.05);
    }

    // A cold set of tyres spins up off the line and bites again as its rubber
    // comes round under the car.
    if (this.traction < 1) {
      this.traction = Math.min(1, this.traction + dt * 0.9);
    }

    // A standing car cannot steer, and a very fast one turns a little wider.
    const authority = clamp(speedAbs / 6, 0, 1)
      * (1 - 0.32 * clamp(speedAbs / this.stats.topSpeed, 0, 1))
      * (airborne ? 0.35 : 1);
    const direction = forwardSpeed < -0.2 ? -1 : 1;
    this.heading += steer * 1.9 * this.stats.handling * authority * direction * dt;

    sin = Math.sin(this.heading);
    cos = Math.cos(this.heading);

    // Slicks hold while the road is dry and give most of it back in the rain,
    // where the wet road takes its own bite out of every car.
    const wet = this.surface.wet ?? 0;
    const slicks = (this.stats.slickGrip ?? 0) * (1 - wet * 0.9);

    // A set of tyres goes off as it is slid, and a worn set bites less. A
    // transbrake holds the car on the green and puts more of it off at a time.
    if (speedAbs > 6 && (handbrake || Math.abs(sideSpeed) > 4)) {
      this.tyres = Math.max(0, this.tyres - dt * WEAR * (this.stats.tyreWear ?? 1));
    }

    // Warm rubber grips harder than cold: a couple of laps' worth of sliding
    // puts a little more bite under it.
    const grip = (this.stats.grip + slicks)
      * (this.surface.grip ?? 1)
      * (0.82 + 0.18 * this.tyres)
      * (1 + 0.12 * this.tyresHeat)
      * (handbrake ? 0.22 : 1);
    sideSpeed *= Math.max(0, 1 - grip * dt);
    sideSpeed = clamp(sideSpeed, -28, 28);
    forwardSpeed = clamp(forwardSpeed, -14, top);

    this.vx = sin * forwardSpeed + cos * sideSpeed;
    this.vz = cos * forwardSpeed - sin * sideSpeed;

    this.position.x += this.vx * dt;
    this.position.z += this.vz * dt;

    // Off the ramp the car is a thrown object: gravity is the only thing on it
    // until the wheels find the road again.
    if (this.position.y > 0 || this.vy !== 0) {
      this.vy -= GRAVITY * dt;
      this.position.y = Math.max(0, this.position.y + this.vy * dt);
      if (this.position.y <= 0) this.vy = 0;
    }

    // The paint picks up road grime as the miles go by, and only the wash
    // takes it back off.
    this.grime = Math.min(1, this.grime + Math.abs(forwardSpeed) * dt * GRIME);
    if (this.grime - this.grimeShown > 0.02) {
      this.grimeShown = this.grime;
      this.applyFinish();
    }

    this.impact = 0;
    this.collide();

    this.speed = this.vx * sin + this.vz * cos;
    this.lateral = this.vx * cos - this.vz * sin;

    this.launch(dt);
    this.animate(dt, steer, throttle, brake);
  }

  /// The part of the lift the nose comes up to off the line: a wheelie bar on
  /// the back holds it down, so each level of it puts the front wheels down.
  get wheelieLift() {
    const bar = clamp(this.stats.wheelieBar ?? 0, 0, 5);
    return 1 - WHEELIE_BAR * bar;
  }

  /// A hard launch from a standstill picks the front wheels up off the road: it
  /// is held while the throttle is in, and comes back down as the car finds
  /// grip or the throttle comes out of it. A rolling start never lifts it.
  launch(dt) {
    if (this.wheelieCool > 0) this.wheelieCool -= dt;

    if (this.wheelie > 0) {
      this.wheelieTime += dt;

      const held = this.throttle > 0.5
        && Math.abs(this.speed) < WHEELIE_SPEED
        && this.wheelieTime < WHEELIE_TIME
        && this.position.y < 0.05;

      const step = (held ? WHEELIE_RISE : -WHEELIE_FALL) * dt;
      this.wheelie = clamp(this.wheelie + step, 0, 1);
      this.wheelieHigh = Math.max(this.wheelieHigh, this.wheelie);

      // A car that hooked up hard with no wheelie bar on the back comes down
      // on its bumper as the nose lands: the drive drops out of it for a moment,
      // so a run can be lost before it has even got away.
      if (this.wheelie <= 0) {
        if (this.wheelieHigh * this.wheelieLift > WHEELIE_SLAM) {
          this.slam = SLAM_TIME;
        }

        this.wheelieHigh = 0;
      }

      return;
    }

    if (this.wheelieCool > 0 || this.position.y > 0.05) return;
    if (Math.abs(this.speed) > 1.5 || this.throttle <= 0.8) return;
    if (this.fuel <= 0.001) return;

    this.wheelie = 0.12;
    this.wheelieTime = 0;
    this.wheelieHigh = this.wheelie;
    this.wheelieCool = WHEELIE_COOL;
  }

  /// Pushes the car out of anything solid it drove into and kills the part of
  /// the velocity that was going into the wall. The car is one circle, which is
  /// coarse for a long car but never lets a corner clip through a building.
  collide() {
    const radius = 1.7;
    for (const box of this.colliders) {
      const nearX = clamp(this.position.x, box.minX, box.maxX);
      const nearZ = clamp(this.position.z, box.minZ, box.maxZ);
      const dx = this.position.x - nearX;
      const dz = this.position.z - nearZ;
      const distanceSquared = dx * dx + dz * dz;
      if (distanceSquared > radius * radius) continue;

      let nx;
      let nz;
      let push;
      if (distanceSquared > 1e-5) {
        const distance = Math.sqrt(distanceSquared);
        nx = dx / distance;
        nz = dz / distance;
        push = radius - distance;
      } else {
        // The centre is inside the box: leave through the nearest side.
        const toLeft = this.position.x - box.minX;
        const toRight = box.maxX - this.position.x;
        const toBack = this.position.z - box.minZ;
        const toFront = box.maxZ - this.position.z;
        const nearest = Math.min(toLeft, toRight, toBack, toFront);
        if (nearest === toLeft) {
          nx = -1; nz = 0; push = toLeft + radius;
        } else if (nearest === toRight) {
          nx = 1; nz = 0; push = toRight + radius;
        } else if (nearest === toBack) {
          nx = 0; nz = -1; push = toBack + radius;
        } else {
          nx = 0; nz = 1; push = toFront + radius;
        }
      }

      this.position.x += nx * push;
      this.position.z += nz * push;

      const intoWall = this.vx * nx + this.vz * nz;
      if (intoWall < 0) {
        this.vx -= intoWall * nx * 1.25;
        this.vz -= intoWall * nz * 1.25;
        this.impact = Math.max(this.impact, -intoWall);
      }
    }

    const limit = this.limit;
    if (this.position.x > limit) { this.position.x = limit; this.vx = Math.min(0, this.vx); }
    if (this.position.x < -limit) { this.position.x = -limit; this.vx = Math.max(0, this.vx); }
    if (this.position.z > limit) { this.position.z = limit; this.vz = Math.min(0, this.vz); }
    if (this.position.z < -limit) { this.position.z = -limit; this.vz = Math.max(0, this.vz); }
  }

  animate(dt, steer, throttle, brake) {
    const speedAbs = Math.abs(this.speed);

    const lights = !!this.surface.lights;

    // In the fog the headlights only reach a little past the nose: the pool of
    // light is cut back to about the length of the car ahead of it, and dimmed
    // with it, so the road is driven one street at a time.
    const mist = Math.max(0, Math.min(1, this.surface.mist ?? 0));
    const reach = 1 - mist * 0.45;

    for (const beam of this.beams) {
      beam.visible = lights;
      beam.scale.y = reach;
      beam.position.z = (beam.userData.baseZ ?? beam.position.z) + 3.5 * (reach - 1);
      beam.material.opacity = 0.1 * (1 - mist * 0.5);
    }

    this.spin -= (this.speed / 0.38) * dt;
    for (const wheel of this.wheels) {
      wheel.spin.rotation.x = this.spin;
      if (wheel.front) wheel.steer.rotation.y = steer * 0.4;
    }

    const targetRoll = clamp(steer * speedAbs * 0.0035, -0.14, 0.14);
    // Off the ground the nose follows the throw: up on the way out, and tipped
    // down over as it comes back to the road.
    const targetPitch = this.position.y > 0.05
      ? clamp(this.vy * 0.02, -0.16, 0.26)
      : clamp(brake * 0.03 - throttle * 0.02, -0.05, 0.05);
    const blend = Math.min(1, dt * 6);
    this.roll += (targetRoll - this.roll) * blend;
    this.pitch += (targetPitch - this.pitch) * blend;

    for (const flame of this.flames) {
      flame.visible = this.boosting;
      if (this.boosting) flame.scale.setScalar(0.85 + Math.random() * 0.45);
    }

    // The vapour off the nose: it grows as it blows away and thins out.
    if (this.purge > 0) {
      this.purge -= dt;
      const left = Math.max(0, this.purge / PURGE_TIME);
      this.purgeGroup.visible = left > 0;
      this.purgeGroup.scale.setScalar(0.7 + (1 - left) * 1.3);
      this.purgeMaterial.opacity = 0.55 * left;
    } else {
      this.purgeGroup.visible = false;
    }

    // The pop out of the pipes: a bright flash where each one ends.
    if (this.popTime > 0) {
      this.popTime -= dt;
      const shown = this.popTime > 0;
      for (const pop of this.pops) {
        pop.visible = shown;
        pop.scale.setScalar(0.7 + Math.random() * 0.7);
      }
    } else {
      for (const pop of this.pops) pop.visible = false;
    }

    // The headlights go twice when the player flashes at somebody.
    if (this.lightFlash > 0) {
      this.lightFlash -= dt;
      const phase = 1 - Math.max(0, this.lightFlash) / FLASH_TIME;
      const pulse = Math.abs(Math.sin(phase * Math.PI * 2));
      this.headlightMaterial.emissiveIntensity = 1.2 + pulse * 3.2;
    } else if (this.headlightMaterial.emissiveIntensity !== 1.2) {
      this.headlightMaterial.emissiveIntensity = 1.2;
    }

    this.sync();
  }

  sync() {
    this.group.position.set(this.position.x, this.position.y, this.position.z);
    this.group.rotation.y = this.heading;
    this.body.rotation.z = this.roll;
    this.applyTilt();
  }

  /// Where the car sits on its wheels: turned about the back axle by however
  /// much of a wheelie it is in, so the shell and the front wheels come up off
  /// the road together and the back wheels stay on it. A wheelie bar on the back
  /// holds the nose down, so the front wheels come up lower off the line, and the
  /// hydraulics pumped in a box at the drift lot lift it as well.
  applyTilt() {
    const angle = this.wheelie * WHEELIE_PITCH * this.wheelieLift
      + this.hop * HOP_PITCH;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);

    const axleY = this.wheelY;
    const axleZ = this.rearAxle;

    // The shell, carried round the back axle.
    const shellY = -axleY;
    const shellZ = -axleZ;

    this.body.position.set(
      0,
      axleY + shellY * cos + shellZ * sin,
      axleZ - shellY * sin + shellZ * cos
    );
    this.body.rotation.x = this.pitch - angle;

    for (let i = 0; i < this.wheels.length; i += 1) {
      const base = this.wheelBase[i];
      const dy = base.y - axleY;
      const dz = base.z - axleZ;

      this.wheels[i].steer.position.set(
        base.x,
        axleY + dy * cos + dz * sin,
        axleZ - dy * sin + dz * cos
      );
    }
  }
}
