// The plates on the car: the clock on how long they stay hot.
//
// A small panel down the side of the screen reading what is left of the time a tray
// taken at the diner counter stays hot, a bar draining with it, and how far the rows
// at the drive-in still are, so a run out to the picture is followed without opening
// the map. It goes away when the tray is delivered, spilled or cold.

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

/// The clock as it reads: the seconds left, a minute at a time.
function clockText(left) {
  const seconds = Math.max(0, Math.ceil(left));
  const minutes = Math.floor(seconds / 60);

  return `${minutes}:${String(seconds - minutes * 60).padStart(2, '0')}`;
}

export class PlateClock {
  constructor() {
    const hud = document.getElementById('hud');

    this.el = element('div', 'bm-plates');

    const top = element('div', 'bm-plates-top');
    this.label = element('div', 'bm-plates-label', 'THE PLATES');
    this.time = element('div', 'bm-plates-time', '0:00');
    top.appendChild(this.label);
    top.appendChild(this.time);

    this.bar = element('div', 'bm-plates-bar');
    this.fill = element('div', 'bm-plates-fill');
    this.bar.appendChild(this.fill);

    this.meta = element('div', 'bm-plates-meta', '');

    this.el.appendChild(top);
    this.el.appendChild(this.bar);
    this.el.appendChild(this.meta);
    this.el.style.display = 'none';

    hud.appendChild(this.el);
  }

  /// `run` is the tray as it stands — how long it stays hot, what is left of that
  /// and how far the rows are — or null with no tray on the car.
  update(run) {
    if (!run) {
      this.hide();
      return;
    }

    const hot = Math.max(0.001, run.total);
    const part = Math.max(0, Math.min(1, run.left / hot));

    this.time.textContent = clockText(run.left);
    this.fill.style.width = `${Math.round(part * 100)}%`;
    this.meta.textContent = `The rows · ${Math.round(run.distance)} m`;

    this.el.classList.toggle('is-low', part <= 0.34);
    this.el.classList.toggle('is-out', part <= 0.16);
    this.el.style.display = '';
  }

  hide() {
    this.el.style.display = 'none';
  }

  dispose() {
    this.el.remove();
  }
}
