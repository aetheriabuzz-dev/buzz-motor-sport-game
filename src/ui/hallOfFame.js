// The hall of fame in the shop: what the strip has come to.
//
// Opened from the forecourt beside the trophy board. The strip's records are a
// column of rows, each with what it came to and the car that ran it — the
// quickest quarter mile, the quickest pass through the trap, the quickest sixty
// feet and the most runs in a night — the newest at the top, and a row is lit
// gold for a record the player holds and greyed out for one nobody has set. The
// bottom carries how many records are kept and how many of them are the player's.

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

export function showHallOfFame({ state, onClose }) {
  const hall = progress.hallOfFame(state);

  const panel = element('div', 'bm-hall');

  // ---- the top bar -------------------------------------------------------

  const top = element('div', 'bm-hall-top');
  top.appendChild(element('div', 'bm-hall-title', 'Hall of fame'));
  top.appendChild(element('div', 'bm-hall-cash', money(state.cash)));

  const closeButton = element('button', 'bm-hall-close');
  closeButton.type = 'button';
  closeButton.setAttribute('aria-label', 'Close the hall of fame');
  closeButton.addEventListener('click', () => close());
  top.appendChild(closeButton);

  panel.appendChild(top);

  // ---- the records, the newest at the top ---------------------------------

  const list = element('div', 'bm-hall-list');

  for (const record of hall.records) {
    const row = element('div', `bm-hall-row${record.held ? ' is-mine' : ' is-empty'}`);

    const info = element('div', 'bm-hall-info');
    info.appendChild(element('div', 'bm-hall-name', record.name));
    info.appendChild(element('div', 'bm-hall-car', record.car
      || (record.held ? 'A car off the street' : 'Nobody has set it yet')));
    row.appendChild(info);

    row.appendChild(element('div', 'bm-hall-value', record.value));

    list.appendChild(row);
  }

  panel.appendChild(list);

  // ---- how many are kept, and how many are the player's -------------------

  const foot = element('div', 'bm-hall-foot');
  foot.appendChild(element('div', 'bm-hall-kept',
    `${hall.kept} records kept`));
  foot.appendChild(element('div', 'bm-hall-yours', hall.yours === 1
    ? '1 is yours'
    : `${hall.yours} are yours`));
  panel.appendChild(foot);

  hud().appendChild(panel);

  function close() {
    panel.remove();
    if (onClose) onClose();
  }

  return { close, primary: close };
}
