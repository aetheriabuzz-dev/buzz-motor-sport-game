// The police scanner: which way the nearest cruiser is, how far off it is and
// whether it is closing on the car or falling back — and the helicopter over a
// hot chase, with whether its light is on the car.

const ARROWS = ['↑', '↗', '→', '↘', '↓', '↙', '←', '↖'];

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

export class Scanner {
  constructor() {
    const hud = document.getElementById('hud');

    this.el = element('div', 'bm-scanner');
    this.police = this.row('Police');
    this.air = this.row('Air');

    this.el.appendChild(this.police.el);
    this.el.appendChild(this.air.el);
    this.el.style.display = 'none';

    hud.appendChild(this.el);
  }

  row(label) {
    const el = element('div', 'bm-scanner-row');
    el.appendChild(element('div', 'bm-scanner-label', label));

    const arrow = element('div', 'bm-scanner-arrow', ARROWS[0]);
    const meta = element('div', 'bm-scanner-meta', '');
    el.appendChild(arrow);
    el.appendChild(meta);

    return { el, arrow, meta };
  }

  /// `sector` is the way the nearest cruiser lies against the nose of the car,
  /// 0 ahead and 4 behind, and `air` is the same for the helicopter with
  /// whether its light is on the car — null while it is still on the ground.
  update({ sector = null, distance = 0, trend = '', air = null } = {}) {
    const police = sector !== null;

    this.police.el.style.display = police ? '' : 'none';
    if (police) {
      this.police.arrow.textContent = ARROWS[sector] ?? ARROWS[0];
      this.police.meta.textContent = trend ? `${distance} m · ${trend}` : `${distance} m`;
    }

    this.air.el.style.display = air ? '' : 'none';
    if (air) {
      this.air.arrow.textContent = ARROWS[air.sector] ?? ARROWS[0];
      this.air.meta.textContent = air.lit
        ? `${air.distance} m · lit`
        : `${air.distance} m · dark`;
    }

    this.el.style.display = police || air ? '' : 'none';
  }

  hide() {
    this.el.style.display = 'none';
  }

  dispose() {
    this.el.remove();
  }
}
