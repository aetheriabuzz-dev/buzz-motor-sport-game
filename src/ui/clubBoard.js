// The car club board in the garage: the strip's regulars and the nights out.
//
// A row for every regular who races at the strip: the car he brings, the laps of
// Crenshaw cruised with him and the night of the last of them, the man the player
// has cruised most with lit gold, and what the club comes to across the bottom.

import * as progress from '../game/progress.js';
import { REGULARS } from '../game/regulars.js';

const hud = () => document.getElementById('hud');

/// The car each of them brings, written as the club would name it.
const CARS = {
  coupe: 'The coupe',
  muscle: 'The muscle car',
  lowrider: 'The lowrider',
  jdm: 'The coupe from Japan'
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

export function showClubBoard({ state, onClose }) {
  const club = progress.carClub(state);

  const panel = element('div', 'bm-club');

  // ---- the top bar --------------------------------------------------------

  const top = element('div', 'bm-club-top');
  top.appendChild(element('div', 'bm-club-title', 'The regulars'));
  top.appendChild(element('div', 'bm-club-cash', money(state.cash)));

  const closeButton = element('button', 'bm-club-close');
  closeButton.type = 'button';
  closeButton.setAttribute('aria-label', 'Close the car club board');
  closeButton.addEventListener('click', () => close());
  top.appendChild(closeButton);

  panel.appendChild(top);

  // ---- a row for every regular -------------------------------------------

  const list = element('div', 'bm-club-list');

  for (const regular of REGULARS) {
    const row = club.rows[regular.id] ?? { laps: 0, week: 0 };
    const line = element('div', `bm-club-row${club.best === regular.id ? ' is-best' : ''}`);

    const info = element('div', 'bm-club-info');
    info.appendChild(element('div', 'bm-club-name', regular.name));
    info.appendChild(element('div', 'bm-club-car',
      CARS[regular.style] ?? 'A car off the strip'));
    line.appendChild(info);

    const numbers = element('div', 'bm-club-numbers');
    numbers.appendChild(element('div', 'bm-club-laps',
      row.laps === 1 ? '1 lap' : `${row.laps} laps`));
    numbers.appendChild(element('div', 'bm-club-night',
      row.week > 0 ? `week ${row.week}` : '—'));
    line.appendChild(numbers);

    list.appendChild(line);
  }

  panel.appendChild(list);

  // ---- what the club comes to --------------------------------------------

  const cruises = club.cruises === 1 ? '1 cruise' : `${club.cruises} cruises`;
  const laps = club.laps === 1 ? '1 lap' : `${club.laps} laps`;

  panel.appendChild(element('div', 'bm-club-foot', `${cruises} · ${laps} with the regulars`));

  hud().appendChild(panel);

  function close() {
    panel.remove();
    if (onClose) onClose();
  }

  return { close, primary: close };
}
