// The set-up card in the garage.
//
// What the car is set up with on one card: what it comes to on the scales, what
// the class allows at the strip, how far it has been stripped out, the cage it
// carries, the pressures its rear set is set at and the parts fitted. It is written
// again as the car is worked.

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

/// The pips of a part, with the level it has been taken to.
function pips(level, max) {
  const track = element('div', 'bm-pips');
  for (let i = 0; i < max; i += 1) {
    track.appendChild(element('span', i < level ? 'bm-pip on' : 'bm-pip'));
  }
  return track;
}

/// What the rear set is set at, as a word: soft, stock or hard.
function pressureName(key) {
  const option = progress.TYRE_PRESSURES.find((entry) => entry.key === key);
  return option ? option.name : 'Stock';
}

export function showSetupCard({ state, onClose }) {
  const sheet = progress.setupSheet(state);

  const panel = element('div', 'bm-setup');

  // ---- the top bar -------------------------------------------------------

  const top = element('div', 'bm-setup-top');
  top.appendChild(element('div', 'bm-setup-title', 'Set-up'));
  top.appendChild(element('div', 'bm-setup-cash', money(state.cash)));

  const closeButton = element('button', 'bm-setup-close');
  closeButton.type = 'button';
  closeButton.setAttribute('aria-label', 'Close the set-up card');
  closeButton.addEventListener('click', () => close());
  top.appendChild(closeButton);

  panel.appendChild(top);

  // ---- the car, and what it is set up for --------------------------------

  const head = element('div', 'bm-setup-head');
  head.appendChild(element('div', 'bm-setup-car', sheet.car.name));

  const plateRow = element('div', 'bm-setup-plate');
  plateRow.appendChild(element('span', 'bm-setup-plateno', sheet.plate || '—'));
  plateRow.appendChild(element('span', 'bm-setup-platefor', 'Set up for the strip'));
  head.appendChild(plateRow);

  panel.appendChild(head);

  // ---- what it is set up with, a row at a time ---------------------------

  const list = element('div', 'bm-setup-list');

  const line = (label, value, track) => {
    const row = element('div', 'bm-setup-row');
    row.appendChild(element('span', 'bm-setup-label', label));
    row.appendChild(element('span', 'bm-setup-value', value));
    if (track) row.appendChild(track);
    return row;
  };

  list.appendChild(line('On the scales',
    `${sheet.weight.toLocaleString('en-US')} kg`));

  // What the class allows at the strip, and what the car comes to against it: lit
  // amber when it is over and gold when it is under, with what a strip-out would
  // take off a step at a time and what is still to come out of it.
  const over = sheet.class.over;

  const classRow = line('The class',
    `${sheet.weight.toLocaleString('en-US')} of `
    + `${sheet.class.limit.toLocaleString('en-US')} kg`);
  classRow.querySelector('.bm-setup-value').classList.add(over > 0 ? 'is-over' : 'is-under');
  list.appendChild(classRow);

  list.appendChild(element('div', 'bm-setup-class', over > 0
    ? `Over by ${over.toLocaleString('en-US')} kg · strip ${sheet.class.step} kg a step, `
      + `${sheet.class.left.toLocaleString('en-US')} kg still to come out`
    : `${(-over).toLocaleString('en-US')} kg under · strip ${sheet.class.step} kg a step, `
      + `${sheet.class.left.toLocaleString('en-US')} kg still to come out`));

  list.appendChild(line('Corner weights',
    `${sheet.corners.level} of ${sheet.corners.max}`,
    pips(sheet.corners.level, sheet.corners.max)));
  list.appendChild(line('Stripped out',
    `${sheet.trim.level} of ${sheet.trim.max}`,
    pips(sheet.trim.level, sheet.trim.max)));
  list.appendChild(line('Roll cage',
    `${sheet.cage.level} of ${sheet.cage.max}`,
    pips(sheet.cage.level, sheet.cage.max)));
  list.appendChild(line('Tyre pressures', pressureName(sheet.pressure)));

  list.appendChild(element('div', 'bm-setup-sub', 'Parts fitted'));

  for (const part of sheet.parts) {
    list.appendChild(line(
      `${part.name} · ${part.detail}`,
      part.level >= part.max ? 'MAX' : `${part.level} of ${part.max}`,
      pips(part.level, part.max)
    ));
  }

  panel.appendChild(list);

  // ---- when the card was last written -----------------------------------

  const written = sheet.written > 0
    ? new Date(sheet.written).toLocaleDateString('en-US', {
      month: 'short', day: 'numeric', year: 'numeric'
    })
    : 'nothing yet';

  panel.appendChild(element('div', 'bm-setup-note',
    `Written ${written} · week ${(Number(state.week) || 0) + 1}`));

  hud().appendChild(panel);

  function close() {
    panel.remove();
    if (onClose) onClose();
  }

  return { close, primary: close };
}
