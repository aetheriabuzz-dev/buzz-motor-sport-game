// The fleet: every car in the garage on one board.
//
// A row a car: the car and its plate on the left, four small gauges in the
// middle — the tank, the tyres, the grime and the dents — and on the right the
// one thing it needs, lit in amber, or that it is all set, in gold. A row is
// taken with a tap, and the car is the one driven out of the shop.

import * as progress from '../game/progress.js';

const hud = () => document.getElementById('hud');

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function money(value) {
  return `$${Math.round(value).toLocaleString('en-US')}`;
}

/// What the row calls the thing a car needs.
const NEEDS = {
  pumps: 'The pumps',
  tyres: 'Fresh tyres',
  wash: 'The wash',
  strip: 'A strip-out',
  pressures: 'A set of pressures'
};

/// What the rear set is pumped to, as a word: soft, stock or hard.
function pressureName(key) {
  const option = progress.TYRE_PRESSURES.find((entry) => entry.key === key);
  return option ? option.name : 'Stock';
}

/// One of the four gauges: a bar, or a dash where the car is not out and the
/// reading is not known.
function gauge(name, value, colour) {
  const row = element('div', 'bm-fleet-gauge');
  row.appendChild(element('span', 'bm-fleet-gauge-name', name));

  if (value === null || value === undefined) {
    row.appendChild(element('span', 'bm-fleet-gauge-none', '—'));
    return row;
  }

  const bar = element('div', 'bm-fleet-gauge-bar');
  const fill = element('div', 'bm-fleet-gauge-fill');
  fill.style.width = `${Math.round(Math.max(0, Math.min(1, value)) * 100)}%`;
  if (colour) fill.style.background = colour;
  bar.appendChild(fill);
  row.appendChild(bar);

  return row;
}

export function showFleetBoard({ state, live, onTake, onClose }) {
  const panel = element('div', 'bm-fleet');
  hud().appendChild(panel);

  const render = () => {
    panel.replaceChildren();

    // ---- the top bar -----------------------------------------------------

    const top = element('div', 'bm-fleet-top');
    top.appendChild(element('div', 'bm-fleet-title', 'The fleet'));
    top.appendChild(element('div', 'bm-fleet-cash', money(state.cash)));

    const closeButton = element('button', 'bm-fleet-close');
    closeButton.type = 'button';
    closeButton.setAttribute('aria-label', 'Close the fleet board');
    closeButton.addEventListener('click', () => close());
    top.appendChild(closeButton);

    panel.appendChild(top);

    // ---- a car a row ----------------------------------------------------

    const list = element('div', 'bm-fleet-list');

    for (const car of progress.fleetCars(state, live)) {
      const row = element('div',
        `bm-fleet-row${car.active ? ' is-active' : ''}${car.held ? ' is-held' : ''}`);

      const info = element('div', 'bm-fleet-info');
      info.appendChild(element('div', 'bm-fleet-name', car.name));

      const tag = element('div', 'bm-fleet-tag', car.plate);
      if (car.active) tag.appendChild(element('span', 'bm-fleet-driving', 'Driving'));
      else if (car.held) tag.appendChild(element('span', 'bm-fleet-yard', 'In the yard'));
      info.appendChild(tag);

      // What it comes to on the scales, the cage it carries and the weight
      // bolted back into it, and the pressures its rear set is pumped to.
      const set = [
        `${car.weight.toLocaleString('en-US')} kg`,
        pressureName(car.pressure),
        car.cage > 0 ? `cage ${car.cage}` : null,
        car.ballast > 0 ? `ballast ${car.ballast}` : null
      ].filter(Boolean).join(' · ');
      info.appendChild(element('div', 'bm-fleet-setup', set));
      row.appendChild(info);

      // The four of them: the tank, the tyres, the grime and the dents.
      const gauges = element('div', 'bm-fleet-gauges');
      gauges.appendChild(gauge('Fuel', car.fuel, 'linear-gradient(90deg, #ffe9b8, #ffc23d)'));
      gauges.appendChild(gauge('Tyres', car.tyres, 'linear-gradient(90deg, #f7f1ff, #a9b4d0)'));
      gauges.appendChild(gauge('Grime', car.grime, 'linear-gradient(90deg, #c9b49a, #8a7a66)'));
      gauges.appendChild(gauge('Dents', car.damage, 'linear-gradient(90deg, #ff8a5a, #c81f1f)'));
      row.appendChild(gauges);

      // What it needs, or that there is nothing it needs.
      if (car.held) {
        row.appendChild(element('span', 'bm-fleet-set', 'In the yard'));
      } else if (car.need) {
        row.appendChild(element('span', 'bm-fleet-need', NEEDS[car.need]));
      } else {
        row.appendChild(element('span', 'bm-fleet-set', 'All set'));
      }

      if (!car.held) {
        const take = element('button', 'bm-badge', 'Take it');
        take.type = 'button';
        take.setAttribute('aria-label', `Take the ${car.name}`);
        take.addEventListener('click', () => {
          if (onTake) onTake(car.id);
        });
        row.appendChild(take);
      }

      list.appendChild(row);
    }

    panel.appendChild(list);
  };

  render();

  function close() {
    panel.remove();
    if (onClose) onClose();
  }

  return { close, primary: close };
}
