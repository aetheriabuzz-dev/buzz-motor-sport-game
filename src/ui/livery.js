// The livery editor in the paint bay: a second colour across the body, a stripe
// down the doors, and a racing number on them.
//
// Everything is picked on a draft of the car's livery and painted on with one
// button, which charges for what has changed and nothing that has not. The car in
// the garage repaints as each pick is made, before anything has been paid for.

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

function hexOf(value) {
  return `#${Number(value).toString(16).padStart(6, '0')}`;
}

/// The second colour, mixed out of the trim the car already wears: the same
/// mix the car itself is painted with, so the panel and the car agree.
function secondColour(accent) {
  const value = Number(accent) || 0;

  const mix = (channel) => Math.round(channel + (0x14 - channel) * 0.32);
  const red = mix((value >> 16) & 0xff);
  const green = mix((value >> 8) & 0xff);
  const blue = mix(value & 0xff);

  return (red << 16) | (green << 8) | blue;
}

export function showLivery({ state, carId, onPreview, onPaint, onClose }) {
  const car = progress.getCar(carId);
  const paint = progress.paintFor(state, carId);
  const body = hexOf(paint.color);
  const second = hexOf(secondColour(paint.accent));
  const draft = { ...progress.liveryFor(state, carId) };

  const panel = element('div', 'bm-livery');
  hud().appendChild(panel);

  let shellEl;
  let roofEl;
  let sillEl;
  let stripeEl;
  let numberEl;
  let costEl;
  let paintButton;

  /// The car in profile, painted as it is being picked.
  const drawCar = () => {
    if (!shellEl) return;

    shellEl.style.background = body;
    roofEl.style.background = draft.split === 'high' ? second : 'rgba(10, 8, 16, 0.86)';
    sillEl.style.background = second;
    sillEl.style.visibility = draft.split === 'low' ? 'visible' : 'hidden';

    stripeEl.className = `bm-livery-strip is-${draft.stripe}`;
    numberEl.textContent = draft.number;
    numberEl.style.visibility = draft.number ? 'visible' : 'hidden';
  };

  /// The preview and what it would all come to, kept up to date as it is picked.
  const refresh = () => {
    drawCar();

    const cost = progress.liveryCost(state, carId, draft);
    if (costEl) costEl.textContent = cost > 0 ? money(cost) : 'Nothing to pay';
    if (paintButton) paintButton.disabled = state.cash < cost;

    if (onPreview) onPreview(draft);
  };

  const render = () => {
    panel.replaceChildren();

    // ---- the top bar -----------------------------------------------------
    const top = element('div', 'bm-livery-top');
    top.appendChild(element('div', 'bm-livery-title', 'The livery'));
    top.appendChild(element('div', 'bm-livery-cash', money(state.cash)));

    const closeButton = element('button', 'bm-livery-close');
    closeButton.type = 'button';
    closeButton.setAttribute('aria-label', 'Close the livery editor');
    closeButton.addEventListener('click', () => close());
    top.appendChild(closeButton);
    panel.appendChild(top);

    // ---- the car on the left, the picks on the right ---------------------
    const main = element('div', 'bm-livery-main');

    const board = element('div', 'bm-livery-board');
    const mini = element('div', 'bm-livery-car');

    roofEl = element('div', 'bm-livery-roof');
    shellEl = element('div', 'bm-livery-shell');
    sillEl = element('div', 'bm-livery-sill');
    stripeEl = element('div', 'bm-livery-strip');
    numberEl = element('div', 'bm-livery-num');

    mini.appendChild(roofEl);
    mini.appendChild(shellEl);
    mini.appendChild(sillEl);
    mini.appendChild(stripeEl);
    mini.appendChild(numberEl);
    mini.appendChild(element('div', 'bm-livery-wheel is-front'));
    mini.appendChild(element('div', 'bm-livery-wheel is-back'));
    board.appendChild(mini);
    main.appendChild(board);

    const picks = element('div', 'bm-livery-picks');

    const pickRow = (label, choices, picked, pick) => {
      const row = element('div', 'bm-livery-row');
      row.appendChild(element('div', 'bm-livery-label', label));

      const chips = element('div', 'bm-livery-chips');
      for (const choice of choices) {
        const chip = element('button',
          `bm-livery-chip${picked(choice) ? ' is-on' : ''}`, choice.name);
        chip.type = 'button';
        chip.setAttribute('aria-label', choice.price > 0
          ? `${choice.name} for ${money(choice.price)}`
          : choice.name);
        chip.addEventListener('click', () => {
          pick(choice);
          render();
        });
        chips.appendChild(chip);
      }

      row.appendChild(chips);
      return row;
    };

    picks.appendChild(pickRow('The split · a second colour across the body',
      progress.LIVERY_SPLITS,
      (choice) => choice.key === draft.split,
      (choice) => { draft.split = choice.key; }));

    picks.appendChild(pickRow('The stripe · down the doors',
      progress.LIVERY_STRIPES,
      (choice) => choice.key === draft.stripe,
      (choice) => { draft.stripe = choice.key; }));

    picks.appendChild(pickRow('The number · on the doors',
      progress.LIVERY_NUMBERS,
      (choice) => choice.number === draft.number,
      (choice) => { draft.number = choice.number; }));

    main.appendChild(picks);
    panel.appendChild(main);

    // ---- what it comes to ------------------------------------------------
    const foot = element('div', 'bm-livery-foot');
    costEl = element('div', 'bm-livery-cost', ' ');

    paintButton = element('button', 'bm-btn primary', 'Paint it on');
    paintButton.type = 'button';
    paintButton.addEventListener('click', () => {
      if (!progress.buyLivery(state, carId, draft)) return;
      if (onPaint) onPaint();
      render();
    });

    foot.appendChild(paintButton);
    foot.appendChild(costEl);
    panel.appendChild(foot);

    panel.appendChild(element('div', 'bm-livery-note',
      'The livery is on the car out in the city, and in a race.'));

    refresh();
  };

  render();

  function close() {
    panel.remove();
    if (onClose) onClose();
  }

  return { close, primary: close };
}
