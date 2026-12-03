// The decal bay: the plate on the back of the car, the line across the bottom
// of the windscreen, and the colour they are painted in.
//
// Everything is picked on a draft of the car's decals and painted on with one
// button, which charges for what has changed and nothing that has not.

import * as progress from '../game/progress.js';

const hud = () => document.getElementById('hud');

const KEYS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'.split('');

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

export function showDecalBay({ state, carId, onPaint, onSponsor, onClose }) {
  const now = progress.decalsFor(state, carId);
  const draft = { ...now };

  const panel = element('div', 'bm-decal');
  hud().appendChild(panel);

  let lineEl;
  let plateEl;
  let costEl;
  let paintButton;

  /// The preview and what it would all cost, kept up to date as it is picked.
  const refresh = () => {
    const paint = hexOf(draft.color);

    if (lineEl) {
      lineEl.textContent = draft.line || ' ';
      lineEl.style.color = paint;
    }

    if (plateEl) {
      plateEl.textContent = draft.plate || ' ';
      plateEl.style.color = paint;
    }

    const cost = progress.decalCost(state, carId, draft);
    if (costEl) costEl.textContent = cost > 0 ? money(cost) : 'Nothing to pay';
    if (paintButton) paintButton.disabled = state.cash < cost;
  };

  const render = () => {
    panel.replaceChildren();

    // ---- the top bar -----------------------------------------------------

    const top = element('div', 'bm-decal-top');
    top.appendChild(element('div', 'bm-decal-title', 'Decals'));
    top.appendChild(element('div', 'bm-decal-cash', money(state.cash)));

    const closeButton = element('button', 'bm-decal-close');
    closeButton.type = 'button';
    closeButton.setAttribute('aria-label', 'Close the decal bay');
    closeButton.addEventListener('click', () => close());
    top.appendChild(closeButton);

    panel.appendChild(top);

    // ---- the car as it reads now -----------------------------------------

    const preview = element('div', 'bm-decal-preview');
    const glass = element('div', 'bm-decal-glass');
    lineEl = element('span', 'bm-decal-line', ' ');
    glass.appendChild(lineEl);
    preview.appendChild(glass);

    plateEl = element('div', 'bm-decal-plate', ' ');
    preview.appendChild(plateEl);
    panel.appendChild(preview);

    // ---- the plate -------------------------------------------------------

    const plateRow = element('div', 'bm-decal-row');
    plateRow.appendChild(element('div', 'bm-decal-label',
      `The plate · ${money(progress.DECAL_PLATE_PRICE)} when it is changed`));

    const keys = element('div', 'bm-decal-keys');
    for (const key of KEYS) {
      const square = element('button', 'bm-decal-key', key);
      square.type = 'button';
      square.setAttribute('aria-label', `${key} on the plate`);
      square.addEventListener('click', () => {
        if (draft.plate.length >= progress.PLATE_LENGTH) return;
        draft.plate += key;
        render();
      });
      keys.appendChild(square);
    }

    const back = element('button', 'bm-decal-key is-wide', 'DEL');
    back.type = 'button';
    back.setAttribute('aria-label', 'Take the last letter off the plate');
    back.addEventListener('click', () => {
      draft.plate = draft.plate.slice(0, -1);
      render();
    });
    keys.appendChild(back);
    plateRow.appendChild(keys);

    const presets = element('div', 'bm-decal-presets');
    for (const preset of progress.PLATE_PRESETS) {
      const chip = element('button', 'bm-decal-preset', preset);
      chip.type = 'button';
      chip.setAttribute('aria-label', `Put ${preset} on the plate`);
      chip.addEventListener('click', () => {
        draft.plate = preset.replace(/[^A-Z0-9]/g, '').slice(0, progress.PLATE_LENGTH);
        render();
      });
      presets.appendChild(chip);
    }
    plateRow.appendChild(presets);
    panel.appendChild(plateRow);

    // ---- the windscreen --------------------------------------------------

    const lineRow = element('div', 'bm-decal-row');
    lineRow.appendChild(element('div', 'bm-decal-label',
      `The windscreen · ${money(progress.DECAL_LINE_PRICE)} when it is changed`));

    const field = element('input', 'bm-decal-field');
    field.type = 'text';
    field.maxLength = progress.LINE_LENGTH;
    field.value = draft.line;
    field.setAttribute('aria-label', 'The line written across the windscreen');
    field.addEventListener('input', () => {
      draft.line = field.value.slice(0, progress.LINE_LENGTH);
      refresh();
    });
    lineRow.appendChild(field);
    panel.appendChild(lineRow);

    // ---- the colour ------------------------------------------------------

    const paintRow = element('div', 'bm-decal-row');
    paintRow.appendChild(element('div', 'bm-decal-label', 'The colour it is painted in'));

    const swatches = element('div', 'bm-decal-swatches');
    for (const option of progress.DECAL_COLORS) {
      const swatch = element('button',
        `bm-decal-swatch${draft.color === option.color ? ' is-on' : ''}`);
      swatch.type = 'button';
      swatch.style.backgroundColor = hexOf(option.color);
      swatch.setAttribute('aria-label', option.price > 0
        ? `${option.name} for ${money(option.price)}`
        : option.name);
      swatch.addEventListener('click', () => {
        draft.color = option.color;
        render();
      });
      swatches.appendChild(swatch);
    }
    paintRow.appendChild(swatches);
    panel.appendChild(paintRow);

    // ---- the sponsor ------------------------------------------------------

    const sponsorRow = element('div', 'bm-decal-row');
    sponsorRow.appendChild(element('div', 'bm-decal-label',
      'The doors · a firm on them, paid once'));

    const sponsors = element('div', 'bm-decal-presets');
    const worn = progress.sponsorFor(state, carId);

    for (const firm of progress.SPONSORS) {
      const price = progress.sponsorCost(state, carId, firm.key);
      const chip = element('button',
        `bm-decal-preset${worn && worn.key === firm.key ? ' is-on' : ''}`, firm.name);
      chip.type = 'button';
      chip.setAttribute('aria-label',
        `${firm.name} on the doors for ${money(firm.price)}, ${money(firm.race)} a race won`);
      chip.disabled = state.cash < price;
      chip.addEventListener('click', () => {
        if (!progress.buySponsor(state, carId, firm.key)) return;
        if (onSponsor) onSponsor();
        render();
      });
      sponsors.appendChild(chip);
    }

    sponsorRow.appendChild(sponsors);
    panel.appendChild(sponsorRow);

    // ---- what it comes to ------------------------------------------------

    const foot = element('div', 'bm-decal-foot');
    costEl = element('div', 'bm-decal-cost', ' ');

    paintButton = element('button', 'bm-btn primary', 'Paint them on');
    paintButton.type = 'button';
    paintButton.addEventListener('click', () => {
      if (!progress.buyDecals(state, carId, draft)) return;
      if (onPaint) onPaint();
      render();
    });

    foot.appendChild(paintButton);
    foot.appendChild(costEl);
    panel.appendChild(foot);

    panel.appendChild(element('div', 'bm-decal-note',
      'The plate is on the car out in the city, and in a race.'));

    refresh();
  };

  render();

  function close() {
    panel.remove();
    if (onClose) onClose();
  }

  return { close, primary: close };
}
