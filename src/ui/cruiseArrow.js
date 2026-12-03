// The arrow round Crenshaw, up while the regulars are out with the player.
//
// A small gold arrow turns against the nose of the car to point down the ring,
// with the corner coming up named beside it and the distance to it counted down,
// so a lap is followed without opening the map. It goes away with the cruise.

const TURNS = {
  straight: 'Straight on',
  left: '◀ Left',
  right: '▶ Right'
};

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

export class CruiseArrow {
  constructor() {
    const hud = document.getElementById('hud');

    this.el = element('div', 'bm-cruise');
    this.arrow = element('div', 'bm-cruise-arrow', '↑');

    const info = element('div', 'bm-cruise-info');
    this.call = element('div', 'bm-cruise-call', '');
    this.meta = element('div', 'bm-cruise-meta', '');

    info.appendChild(this.call);
    info.appendChild(this.meta);

    this.el.appendChild(this.arrow);
    this.el.appendChild(info);
    this.el.style.display = 'none';

    hud.appendChild(this.el);
  }

  /// `guide` is the corner the cruise is running for — which way the ring turns
  /// there, which corner it is of the ring, how far off it stands and the angle
  /// it lies at against the nose of the car — or null with the cruise gone.
  update(guide) {
    if (!guide) {
      this.hide();
      return;
    }

    const degrees = Math.round((guide.angle * 180) / Math.PI);
    this.arrow.style.transform = `rotate(${degrees}deg)`;

    this.call.textContent = TURNS[guide.turn] ?? TURNS.straight;
    this.meta.textContent =
      `${Math.round(guide.distance)} m · corner ${guide.index + 1} of ${guide.total}`;

    this.el.style.display = '';
  }

  hide() {
    this.el.style.display = 'none';
  }

  dispose() {
    this.el.remove();
  }
}
