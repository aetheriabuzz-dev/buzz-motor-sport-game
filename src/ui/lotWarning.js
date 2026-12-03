// The scanner's word on the drive-in: a cruiser called down to the lot.
//
// While the heat is up and the picture is running, the scanner picks up a cruiser
// being sent to close the drive-in down. A small readout under the scanner counts
// down the seconds before it arrives and says whether the car is stood in the lot,
// so the rows can be cleared before the picture is called off.

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

export class LotWarning {
  constructor() {
    const hud = document.getElementById('hud');

    this.el = element('div', 'bm-lotwarn');
    this.label = element('div', 'bm-lotwarn-label', 'The lot');
    this.call = element('div', 'bm-lotwarn-call', 'Cruiser called to the drive-in');
    this.clock = element('div', 'bm-lotwarn-clock', '0s');

    this.el.appendChild(this.label);
    this.el.appendChild(this.call);
    this.el.appendChild(this.clock);
    this.el.style.display = 'none';

    hud.appendChild(this.el);
  }

  /// `warning` is what is left before the cruiser gets there and whether the car is
  /// stood in the lot, or null with nothing on the scanner.
  update(warning) {
    if (!warning || warning.left <= 0) {
      this.hide();
      return;
    }

    this.clock.textContent = `${Math.max(0, Math.ceil(warning.left))}s`;
    this.call.textContent = warning.inLot
      ? 'Calling the lot · get out'
      : 'Called to the drive-in';

    this.el.classList.toggle('is-near', warning.left <= 3);
    this.el.style.display = '';
  }

  hide() {
    this.el.style.display = 'none';
  }

  dispose() {
    this.el.remove();
  }
}
