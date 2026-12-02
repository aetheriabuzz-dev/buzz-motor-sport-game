// A sprint from the lights.
//
// Pull up beside a car sitting at a junction and it revs: two blocks of
// straight road settle it, for whatever the player is willing to put on the
// line. The car runs its own straight line down the same street, and the
// police hear about it whichever way it goes.

const STAKES = [300, 700, 1500];

const AT_THE_LIGHTS = 15;
const SLOW = 7;
const JUNCTION = 26;
const BLOCK = 60;
const BLOCKS = 2;
const FINISH_RADIUS = 14;
const RACE_LIMIT = 30;
const OFFER_LIMIT = 14;

const MAX_SPEED = 30;
const ACCEL = 11;

const road = (value) => Math.max(-180, Math.min(180, Math.round(value / 60) * 60));
const limit = (value) => Math.max(-180, Math.min(180, value));

export const STREET_STAKES = STAKES;

export class StreetChallenge {
  constructor({ getPlayer, onOffer, onResult, onCancel }) {
    this.getPlayer = getPlayer;
    this.onOffer = onOffer;
    this.onResult = onResult;
    this.onCancel = onCancel;

    this.state = 'idle';
    this.car = null;
    this.finish = null;
    this.stake = 0;
    this.offerTimer = 0;
    this.raceTimer = 0;
    this.carSpeed = 0;
    this.cooldown = 6;
  }

  update(dt, traffic) {
    if (this.cooldown > 0) this.cooldown -= dt;

    if (this.state === 'racing') {
      this.run(dt);
      return;
    }

    if (this.state === 'offered') {
      const player = this.getPlayer();
      this.offerTimer += dt;

      const away = this.car
        ? Math.hypot(this.car.x - player.position.x, this.car.z - player.position.z)
        : 999;

      // A kid will not wait at the lights for ever.
      if (away > 20 || this.offerTimer > OFFER_LIMIT) this.cancel();
      return;
    }

    if (this.cooldown > 0 || !traffic) return;

    const player = this.getPlayer();
    if (Math.abs(player.speed) > SLOW) {
      this.offerTimer = 0;
      return;
    }

    let nearest = null;
    let nearestDistance = AT_THE_LIGHTS;

    for (const car of traffic.cars) {
      if (car.held) continue;

      const distance = Math.hypot(car.x - player.position.x, car.z - player.position.z);
      if (distance > nearestDistance) continue;

      // It has to be sitting at a junction, not half way down a block.
      const offJunction = Math.hypot(car.x - road(car.x), car.z - road(car.z));
      if (offJunction > JUNCTION) continue;

      nearest = car;
      nearestDistance = distance;
    }

    if (!nearest) {
      this.offerTimer = 0;
      return;
    }

    this.offerTimer += dt;
    if (this.offerTimer < 0.4) return;

    this.offerTimer = 0;
    this.open(nearest);
  }

  open(car) {
    const start = { x: road(car.x), z: road(car.z) };
    const alongX = Math.abs(Math.sin(car.heading)) > Math.abs(Math.cos(car.heading));
    let sign = alongX
      ? Math.sign(Math.sin(car.heading)) || 1
      : Math.sign(Math.cos(car.heading)) || 1;

    // Two blocks down the same street, and the other way when the map runs out.
    const reach = BLOCK * BLOCKS;
    let finish;
    if (alongX) {
      finish = { x: limit(start.x + reach * sign), z: start.z };
      if (Math.abs(finish.x - start.x) < reach) {
        finish = { x: limit(start.x - reach * sign), z: start.z };
      }
    } else {
      finish = { x: start.x, z: limit(start.z + reach * sign) };
      if (Math.abs(finish.z - start.z) < reach) {
        finish = { x: start.x, z: limit(start.z - reach * sign) };
      }
    }

    this.car = car;
    this.finish = finish;
    this.carSpeed = 0;
    this.stake = STAKES[0];
    this.state = 'offered';

    car.held = true;
    car.stun = 0;

    if (this.onOffer) this.onOffer(STAKES, car.name ?? 'a kid from the block');
  }

  accept(stake) {
    if (this.state !== 'offered' || !this.car) return false;
    this.stake = stake;
    this.raceTimer = 0;
    this.carSpeed = 0;
    this.state = 'racing';
    return true;
  }

  decline() {
    if (this.state === 'offered') this.cancel();
  }

  cancel() {
    if (this.car) this.car.held = false;
    this.car = null;
    this.finish = null;
    this.state = 'idle';
    this.offerTimer = 0;
    this.cooldown = Math.max(this.cooldown, 5);
    if (this.onCancel) this.onCancel();
  }

  run(dt) {
    const player = this.getPlayer();
    this.raceTimer += dt;
    this.carSpeed = Math.min(MAX_SPEED, this.carSpeed + ACCEL * dt);

    const dx = this.finish.x - this.car.x;
    const dz = this.finish.z - this.car.z;
    const distance = Math.hypot(dx, dz);

    if (distance < 5) {
      this.settle(false);
      return;
    }

    const step = Math.min(distance, this.carSpeed * dt);
    this.car.x += (dx / distance) * step;
    this.car.z += (dz / distance) * step;
    this.car.heading = Math.atan2(dx, dz);

    const toFinish = Math.hypot(
      this.finish.x - player.position.x,
      this.finish.z - player.position.z
    );

    if (toFinish < FINISH_RADIUS) {
      this.settle(true);
      return;
    }

    if (this.raceTimer > RACE_LIMIT) this.settle(false);
  }

  settle(won) {
    const stake = this.stake;
    const name = this.car ? this.car.name : 'the kid';

    if (this.car) this.car.held = false;
    this.car = null;
    this.finish = null;
    this.state = 'idle';
    this.offerTimer = 0;
    this.cooldown = 8;

    if (this.onResult) this.onResult({ won, stake, name });
  }
}
