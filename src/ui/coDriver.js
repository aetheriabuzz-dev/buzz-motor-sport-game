// The co-driver in the passenger seat, calling the corner ahead.
//
// One small readout beside the road: which way the next gate turns, how far it
// is, and a word when a rival is alongside or the car is going the wrong way.
// A wet race gets a different call for the braking.

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

const CALLS = {
  straight: 'Straight on',
  left: '◀ Left',
  right: '▶ Right',
  hairpin: '⟲ Hairpin'
};

const WARNINGS = {
  rival: 'Rival alongside',
  wrong: 'Wrong way'
};

export class CoDriver {
  constructor() {
    const hud = document.getElementById('hud');

    this.el = element('div', 'bm-codriver');
    this.who = element('div', 'bm-codriver-who', 'Big Mike');
    this.call = element('div', 'bm-codriver-call', '');
    this.meta = element('div', 'bm-codriver-meta', '');
    this.warn = element('div', 'bm-codriver-warn', '');

    this.el.appendChild(this.who);
    this.el.appendChild(this.call);
    this.el.appendChild(this.meta);
    this.el.appendChild(this.warn);
    this.el.style.display = 'none';

    hud.appendChild(this.el);
  }

  update({ call, distance, wet, warn }) {
    this.call.textContent = CALLS[call] ?? CALLS.straight;

    // A wet gate is called with the braking, because the car will not stop
    // where it used to.
    this.meta.textContent = wet && distance < 120
      ? `${distance} m · brake early`
      : `${distance} m`;

    this.warn.textContent = WARNINGS[warn] ?? '';
    this.warn.classList.toggle('is-on', !!warn);

    this.el.style.display = '';
  }

  hide() {
    this.el.style.display = 'none';
  }

  dispose() {
    this.el.remove();
  }
}
