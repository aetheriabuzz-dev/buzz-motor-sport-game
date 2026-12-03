// The race builder in the garage.
//
// Five rows of chips: the route, the laps, the field that lines up, the weather
// and whether it runs at midnight. The purse and the entry fee follow what is
// picked, and the last race built can be run again in one tap.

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

export function showRaceBuilder({ state, onRun, onRunLast, onClose }) {
  const panel = element('div', 'bm-builder');
  hud().appendChild(panel);

  const render = () => {
    panel.replaceChildren();

    const custom = progress.customRace(state);
    const last = progress.customLast(state);
    const purse = progress.customPurse(custom);
    const fee = progress.customFee(custom);

    // ---- the top bar -----------------------------------------------------

    const top = element('div', 'bm-builder-top');
    top.appendChild(element('div', 'bm-builder-title', 'Build a race'));
    top.appendChild(element('div', 'bm-builder-cash', money(state.cash)));

    const closeButton = element('button', 'bm-builder-close');
    closeButton.type = 'button';
    closeButton.setAttribute('aria-label', 'Close the race builder');
    closeButton.addEventListener('click', () => close());
    top.appendChild(closeButton);

    panel.appendChild(top);

    // ---- the five rows of chips -----------------------------------------

    const rows = element('div', 'bm-builder-rows');

    const row = (label, options, picked, onPick) => {
      const line = element('div', 'bm-builder-row');
      line.appendChild(element('div', 'bm-builder-label', label));

      const chips = element('div', 'bm-builder-chips');
      for (const option of options) {
        const chip = element('button',
          `bm-builder-chip${option.value === picked ? ' is-on' : ''}`, option.name);
        chip.type = 'button';
        chip.setAttribute('aria-label', `${label}: ${option.name}`);
        chip.addEventListener('click', () => {
          progress.setCustomRace(state, onPick(option.value));
          render();
        });
        chips.appendChild(chip);
      }

      line.appendChild(chips);
      rows.appendChild(line);
    };

    row('Route', [
      { value: 'blocks', name: 'The Blocks' },
      { value: 'crenshaw', name: 'Crenshaw Run' },
      { value: 'harbor', name: 'Harbor Loop' },
      { value: 'strip', name: 'The Strip' }
    ], custom.route, (value) => ({ route: value }));

    row('Laps', [
      { value: 1, name: '1' },
      { value: 2, name: '2' },
      { value: 3, name: '3' }
    ], custom.laps, (value) => ({ laps: value }));

    row('Rivals', [
      { value: 1, name: '1' },
      { value: 2, name: '2' },
      { value: 3, name: '3' }
    ], custom.rivals, (value) => ({ rivals: value }));

    const wet = custom.wet;
    row('Weather', [
      { value: false, name: 'Dry' },
      { value: true, name: 'Rain' }
    ], wet, (value) => ({ wet: value }));

    const night = custom.night;
    row('Night', [
      { value: false, name: 'Daylight' },
      { value: true, name: 'Midnight' }
    ], night, (value) => ({ night: value }));

    panel.appendChild(rows);

    // ---- what it pays and what it costs ----------------------------------

    const summary = element('div', 'bm-builder-summary');
    summary.appendChild(element('div', 'bm-builder-purse', `Pays ${money(purse)}`));
    summary.appendChild(element('div', 'bm-builder-fee', `Entry ${money(fee)}`));
    panel.appendChild(summary);

    // ---- run it, or run the last one built -------------------------------

    const foot = element('div', 'bm-builder-foot');

    const run = element('button', 'bm-btn primary', 'Run it');
    run.type = 'button';
    run.setAttribute('aria-label', `Run the built race for ${money(fee)}`);
    run.disabled = state.cash < fee;
    run.addEventListener('click', () => onRun());
    foot.appendChild(run);

    const again = element('button', 'bm-btn', 'Best of mine');
    again.type = 'button';
    again.setAttribute('aria-label', 'Run the last race built');
    if (!last || state.cash < progress.customFee(last)) again.disabled = true;
    again.addEventListener('click', () => onRunLast());
    foot.appendChild(again);

    panel.appendChild(foot);
  };

  render();

  function close() {
    panel.remove();
    if (onClose) onClose();
  }

  return { close, primary: close };
}
