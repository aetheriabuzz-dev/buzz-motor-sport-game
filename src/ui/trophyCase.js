// The trophy case in the garage: what the night ladder came to.
//
// The champion's trophy on its gold shelf with what his run paid, a row for every
// rung of the ladder with the clock it was taken in, and the strip's two records
// under them. Until the ladder is cleared the shelf holds a gold medal instead.

import * as progress from '../game/progress.js';

const hud = () => document.getElementById('hud');

/// The car a rival brings down the ladder, written as the shop would name it.
const CARS = {
  coupe: 'The coupe',
  muscle: 'The muscle car',
  lowrider: 'The lowrider',
  jdm: 'The coupe from Japan',
  hyper: 'The hypercar'
};

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function money(value) {
  return `$${Math.round(value).toLocaleString('en-US')}`;
}

function timeString(seconds) {
  return `${seconds.toFixed(2)}s`;
}

export function showTrophyCase({ state, onClose }) {
  const trophies = progress.trophyCase(state);

  const panel = element('div', 'bm-trophy');

  // ---- the top bar -------------------------------------------------------

  const top = element('div', 'bm-trophy-top');
  top.appendChild(element('div', 'bm-trophy-title', 'The trophies'));
  top.appendChild(element('div', 'bm-trophy-cash', money(state.cash)));

  const closeButton = element('button', 'bm-trophy-close');
  closeButton.type = 'button';
  closeButton.setAttribute('aria-label', 'Close the trophy case');
  closeButton.addEventListener('click', () => close());
  top.appendChild(closeButton);

  panel.appendChild(top);

  // ---- the gold shelf: the champion's trophy ------------------------------

  const shelf = element('div', 'bm-trophy-shelf');

  if (!trophies.champion.beaten) {
    // No trophy yet: the ladder is still to be cleared and a medal waits.
    shelf.appendChild(element('div', 'bm-trophy-medal', '1st'));
    shelf.appendChild(element('div', 'bm-trophy-name', trophies.champion.name));
    shelf.appendChild(element('div', 'bm-trophy-detail',
      'The ladder is still to be cleared · the medal waits'));

    shelf.appendChild(element('div', 'bm-trophy-purse', money(trophies.champion.purse)));
  } else {
    const cup = element('div', 'bm-trophy-cup is-won');
    shelf.appendChild(cup);

    shelf.appendChild(element('div', 'bm-trophy-name', trophies.champion.name));
    shelf.appendChild(element('div', 'bm-trophy-detail',
      'Beaten at the top of the ladder · the trophy kept'));

    shelf.appendChild(element('div', 'bm-trophy-purse',
      `${money(trophies.champion.purse)} paid`));
  }

  panel.appendChild(shelf);

  // ---- every rung of the ladder ------------------------------------------

  const list = element('div', 'bm-trophy-list');

  for (const rung of trophies.rungs) {
    const row = element('div', `bm-trophy-row${rung.taken ? '' : ' is-untaken'}`);

    const info = element('div', 'bm-trophy-info');
    info.appendChild(element('div', 'bm-trophy-rival', rung.name));
    info.appendChild(element('div', 'bm-trophy-car', CARS[rung.car] || 'A car off the street'));
    row.appendChild(info);

    row.appendChild(element('div', 'bm-trophy-clock',
      rung.taken && rung.time !== null ? timeString(rung.time) : '—'));
    list.appendChild(row);
  }

  panel.appendChild(list);

  // ---- the strip's two records -------------------------------------------

  const records = element('div', 'bm-trophy-records');

  const record = (label, value, car, empty) => {
    const block = element('div', 'bm-trophy-record');
    block.appendChild(element('div', 'bm-trophy-label', label));
    block.appendChild(element('div', 'bm-trophy-value', value));

    if (car) block.appendChild(element('div', 'bm-trophy-recordcar', car));
    if (empty) block.classList.add('is-empty');
    return block;
  };

  records.appendChild(record('Quickest quarter mile',
    trophies.quarter && trophies.quarter.time > 0
      ? timeString(trophies.quarter.time)
      : '—',
    trophies.quarter ? trophies.quarter.car || null : null,
    !trophies.quarter));

  records.appendChild(record('Quickest through the trap',
    trophies.trap.speed > 0 ? `${trophies.trap.speed} km/h` : '—',
    trophies.trap.car || null,
    trophies.trap.speed <= 0));

  panel.appendChild(records);

  // ---- the runs lost -----------------------------------------------------

  panel.appendChild(element('div', 'bm-trophy-lost',
    trophies.lost === 1
      ? '1 run lost down the ladder'
      : `${trophies.lost} runs lost down the ladder`));

  hud().appendChild(panel);

  function close() {
    panel.remove();
    if (onClose) onClose();
  }

  return { close, primary: close };
}
