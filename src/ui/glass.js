// Rain on the glass of the car.
//
// In the hood and bumper views the windscreen is drawn over the picture: drops
// running down it, thicker the heavier the rain, and a pair of wipers sweeping
// across the hood view that speed up as the rain does. On a dry night there is
// nothing on the glass at all.

const hud = () => document.getElementById('hud');

const MAX_DROPS = 130;

export class Glass {
  constructor() {
    this.canvas = document.createElement('canvas');
    this.canvas.className = 'bm-glass';
    this.ctx = this.canvas.getContext('2d');

    this.drops = [];
    this.spawn = 0;
    this.time = 0;
    this.wet = 0;
    this.width = 0;
    this.height = 0;
    this.shown = false;

    hud().insertBefore(this.canvas, hud().firstChild);
    this.hide();
  }

  resize() {
    const width = hud().clientWidth || 390;
    const height = hud().clientHeight || 780;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);

    if (this.width === width && this.height === height) return;

    this.width = width;
    this.height = height;
    this.canvas.width = Math.round(width * ratio);
    this.canvas.height = Math.round(height * ratio);
    this.ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  }

  /// The blade of a wiper: where it pivots and where its tip is now, sweeping
  /// across the glass at the speed the rain asks for.
  blades() {
    const phase = (this.time * (0.55 + this.wet * 0.9)) % 2;
    const sweep = phase > 1 ? 2 - phase : phase;

    const angle = -Math.PI * 0.55 + sweep * Math.PI * 1.1;
    const length = this.height * 0.6;

    return [0.2, 0.8].map((along) => {
      const pivotX = this.width * along;
      const pivotY = this.height * 1.04;

      return {
        pivotX,
        pivotY,
        tipX: pivotX + Math.sin(angle) * length,
        tipY: pivotY - Math.cos(angle) * length
      };
    });
  }

  /// How far a point is from the blade, in pixels.
  distanceToBlade(blade, x, y) {
    const dx = blade.tipX - blade.pivotX;
    const dy = blade.tipY - blade.pivotY;
    const length = dx * dx + dy * dy;
    if (length < 1) return Infinity;

    const along = ((x - blade.pivotX) * dx + (y - blade.pivotY) * dy) / length;
    if (along < 0 || along > 1) return Infinity;

    const nearX = blade.pivotX + dx * along;
    const nearY = blade.pivotY + dy * along;
    return Math.hypot(x - nearX, y - nearY);
  }

  update(dt, { wet = 0, hood = false, active = false } = {}) {
    if (!active) {
      this.hide();
      return;
    }

    this.resize();

    if (!this.shown) {
      this.shown = true;
      this.canvas.style.display = '';
    }

    this.time += dt;
    this.wet = wet;

    const blades = this.blades();

    // New drops land on the glass, faster the heavier the rain is.
    this.spawn += dt * (6 + wet * 78);
    while (this.spawn >= 1) {
      this.spawn -= 1;
      if (this.drops.length >= MAX_DROPS) continue;
      if (Math.random() > 0.3 + wet * 0.7) continue;

      this.drops.push({
        x: Math.random(),
        y: Math.random() * 0.8,
        size: 1.4 + Math.random() * 2.4,
        fall: 0.05 + Math.random() * 0.14
      });
    }

    // The drops run down, and the wipers take the ones they pass through.
    const width = this.width;
    const height = this.height;
    const kept = [];

    for (const drop of this.drops) {
      drop.y += drop.fall * dt * (0.5 + wet * 1.8);

      if (drop.y > 1.02) continue;
      if (Math.random() > 0.9 - wet * 0.35) drop.x = Math.min(1, drop.x + (Math.random() - 0.5) * 0.02);

      if (hood) {
        const x = drop.x * width;
        const y = drop.y * height;
        let wiped = false;

        for (const blade of blades) {
          if (this.distanceToBlade(blade, x, y) < 26) {
            wiped = true;
            break;
          }
        }

        if (wiped) continue;
      }

      kept.push(drop);
    }

    this.drops = kept;
    this.draw(blades, hood);
  }

  draw(blades, hood) {
    const ctx = this.ctx;
    const width = this.width;
    const height = this.height;

    ctx.clearRect(0, 0, width, height);

    for (const drop of this.drops) {
      const x = drop.x * width;
      const y = drop.y * height;

      // The bead of water, and the thin trail behind it.
      ctx.fillStyle = 'rgba(198, 224, 255, 0.34)';
      ctx.beginPath();
      ctx.ellipse(x, y, drop.size, drop.size * 1.35, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(198, 224, 255, 0.14)';
      ctx.lineWidth = drop.size * 1.1;
      ctx.beginPath();
      ctx.moveTo(x, y - drop.size * 4);
      ctx.lineTo(x, y);
      ctx.stroke();
    }

    if (!hood) return;

    // The wipers, sweeping across the bottom of the glass.
    ctx.lineCap = 'round';

    for (const blade of blades) {
      ctx.strokeStyle = 'rgba(16, 12, 22, 0.82)';
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.moveTo(blade.pivotX, blade.pivotY);
      ctx.lineTo(blade.tipX, blade.tipY);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(220, 214, 230, 0.35)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(blade.pivotX, blade.pivotY);
      ctx.lineTo(blade.tipX, blade.tipY);
      ctx.stroke();
    }
  }

  hide() {
    if (!this.shown) {
      this.canvas.style.display = 'none';
      return;
    }

    this.shown = false;
    this.canvas.style.display = 'none';
    this.drops = [];
    this.ctx.clearRect(0, 0, this.width, this.height);
  }

  dispose() {
    this.canvas.remove();
  }
}
