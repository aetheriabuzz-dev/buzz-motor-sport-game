// The race day programme at the strip: who comes to the line tonight.
//
// Every car that could come down the strip tonight, with the rival in it, the car
// it brings, what it comes to on the scales, the cage it carries and the set its
// rear wheels are pumped to, and the class it runs in. The player's own car is at
// the top of the list, and the bottom carries the class limit and what the night
// pays.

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

/// What the rear set is pumped to, as a word: soft, stock or hard.
function pressureName(key) {
  const option = progress.TYRE_PRESSURES.find((entry) => entry.key === key);
  return option ? option.name : 'Stock';
}

export function showProgramme({ state, onClose }) {
  const sheet = progress.programmeSheet(state);

  const panel = element('div', 'bm-programme');

  // ---- the top bar -------------------------------------------------------

  const top = element('div', 'bm-programme-top');
  top.appendChild(element('div', 'bm-programme-title', 'Programme'));
  top.appendChild(element('div', 'bm-programme-cash', money(state.cash)));

  const closeButton = element('button', 'bm-programme-close');
  closeButton.type = 'button';
  closeButton.setAttribute('aria-label', 'Close the race day programme');
  closeButton.addEventListener('click', () => close());
  top.appendChild(closeButton);

  panel.appendChild(top);

  // ---- tonight's entries, a row at a time ---------------------------------

  const list = element('div', 'bm-programme-list');

  for (const entry of sheet.entries) {
    const row = element('div', `bm-programme-row${entry.you ? ' is-you' : ''}`);

    const info = element('div', 'bm-programme-info');
    info.appendChild(element('div', 'bm-programme-rival', entry.name));
    info.appendChild(element('div', 'bm-programme-car', entry.car));
    row.appendChild(info);

    // What it comes to on the scales, the cage it carries and the set its rear
    // wheels are pumped to.
    const specs = element('div', 'bm-programme-specs');
    specs.appendChild(element('div', 'bm-programme-weight',
      `${Math.round(entry.weight).toLocaleString('en-US')} kg`));
    specs.appendChild(element('div', 'bm-programme-set',
      `cage ${entry.cage} · ${pressureName(entry.pressure)}`));
    row.appendChild(specs);

    // The class it runs in: a car over what the class allows is read in amber
    // with what it has to lose.
    const over = entry.weight - sheet.limit;
    row.appendChild(element('div',
      `bm-programme-class${over > 0 ? ' is-over' : ''}`,
      over > 0
        ? `over by ${Math.round(over).toLocaleString('en-US')} kg`
        : 'in the class'));

    list.appendChild(row);
  }

  panel.appendChild(list);

  // ---- the class limit, and what the night pays ---------------------------

  const foot = element('div', 'bm-programme-foot');
  foot.appendChild(element('div', 'bm-programme-limit',
    `The class · ${sheet.limit.toLocaleString('en-US')} kg`));
  foot.appendChild(element('div', 'bm-programme-pays',
    `${money(sheet.pays)} on the night`));
  panel.appendChild(foot);

  hud().appendChild(panel);

  function close() {
    panel.remove();
    if (onClose) onClose();
  }

  return { close, primary: close };
}
