// The driver card in the garage.
//
// The career at a glance: who the driver is and what the car they are driving
// carries on its plate, the races run and won, the miles and the cash, the best
// lap on every route, the car that has done the most miles and the worst wreck
// ever walked away from.

import * as progress from '../game/progress.js';
import { ROUTES } from '../game/city.js';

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

function formatMiles(value) {
  return value < 10 ? value.toFixed(1) : Math.round(value).toLocaleString('en-US');
}

function timeString(seconds) {
  const minutes = Math.floor(seconds / 60);
  const rest = seconds - minutes * 60;
  return `${minutes}:${rest.toFixed(2).padStart(5, '0')}`;
}

/// What a car left at that much damage looks like, in a few words.
function wreckLabel(damage) {
  if (damage <= 0) return 'Nothing yet';
  if (damage < 0.25) return 'A few scuffs';
  if (damage < 0.5) return 'Dents down the door';
  if (damage < 0.75) return 'Heavy dents all over';
  if (damage < 0.95) return 'Wrecked panels';
  return 'Written off';
}

export function showDriverCard({ state, onClose }) {
  const card = progress.driverCard(state);

  const panel = element('div', 'bm-driver');

  // ---- the top bar -------------------------------------------------------

  const top = element('div', 'bm-driver-top');
  top.appendChild(element('div', 'bm-driver-title', 'Driver'));

  const closeButton = element('button', 'bm-driver-close');
  closeButton.type = 'button';
  closeButton.setAttribute('aria-label', 'Close the driver card');
  closeButton.addEventListener('click', () => close());
  top.appendChild(closeButton);

  panel.appendChild(top);

  // ---- who the driver is, and the laps --------------------------------

  const body = element('div', 'bm-driver-body');

  const left = element('div', 'bm-driver-left');
  left.appendChild(element('div', 'bm-driver-name', card.name));
  left.appendChild(element('div', 'bm-driver-titleline', card.title));

  const plateRow = element('div', 'bm-driver-plate');
  plateRow.appendChild(element('span', 'bm-driver-plateno', card.plate || '—'));
  plateRow.appendChild(element('span', 'bm-driver-platecar', card.car));
  left.appendChild(plateRow);

  const laps = element('div', 'bm-driver-laps');
  for (const lap of card.laps) {
    const row = element('div', 'bm-driver-lap');
    row.appendChild(element('span', 'bm-driver-lapname',
      ROUTES[lap.id] ? ROUTES[lap.id].name : lap.id));
    row.appendChild(element('span', 'bm-driver-laptime',
      lap.time === null ? '—' : timeString(lap.time)));
    laps.appendChild(row);
  }
  left.appendChild(laps);
  body.appendChild(left);

  // ---- the three numbers ---------------------------------------------

  const right = element('div', 'bm-driver-right');

  const number = (value, caption) => {
    const block = element('div', 'bm-driver-number');
    block.appendChild(element('div', 'bm-driver-big', value));
    block.appendChild(element('div', 'bm-driver-caption', caption));
    return block;
  };

  right.appendChild(number(
    String(card.wins),
    card.races === 1 ? 'Race won · 1 run' : `Races won · ${card.races} run`
  ));
  right.appendChild(number(`${formatMiles(card.miles)}`, 'Miles driven'));
  right.appendChild(number(money(card.cash), 'In the bank'));
  body.appendChild(right);

  panel.appendChild(body);

  // ---- the two lines along the bottom ---------------------------------

  const foot = element('div', 'bm-driver-foot');
  foot.appendChild(element('div', 'bm-driver-line',
    card.most
      ? `Most driven · ${card.most} ${formatMiles(card.mostMiles)} mi`
      : 'Most driven · nothing in the garage'));
  foot.appendChild(element('div', 'bm-driver-line',
    `Worst wreck · ${wreckLabel(card.worst)}`));
  if (card.champion > 0) {
    foot.appendChild(element('div', 'bm-driver-line',
      'Champion · the ladder beaten, the trophy kept'));
  }
  panel.appendChild(foot);

  const written = new Date().toLocaleDateString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric'
  });
  panel.appendChild(element('div', 'bm-driver-note',
    `Written ${written} · week ${card.week + 1}`));

  hud().appendChild(panel);

  function close() {
    panel.remove();
    if (onClose) onClose();
  }

  return { close, primary: close };
}
