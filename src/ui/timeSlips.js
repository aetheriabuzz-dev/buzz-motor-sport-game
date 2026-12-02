// The time slips off the tower at the strip: every run written on one.
//
// Newest first: the clock, the speed through the trap, the reaction off the green
// and the gap to the car in the other lane, with the car that ran it. Twenty are
// kept at most, so a run made long ago can still be read back.

import * as progress from '../game/progress.js';

const hud = () => document.getElementById('hud');

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

/// The other lane, as it finished: a gap ahead of it, or one to make up on it.
function gapString(gap) {
  if (typeof gap !== 'number') return '—';

  const seconds = Math.abs(gap).toFixed(2);
  if (Math.abs(gap) < 0.005) return 'Dead heat';

  return gap > 0 ? `${seconds}s ahead` : `${seconds}s back`;
}

export function showTimeSlips({ state, onClose }) {
  const panel = element('div', 'bm-slips');
  hud().appendChild(panel);

  const render = () => {
    panel.replaceChildren();

    const slips = progress.timeSlips(state);

    // ---- the top bar -----------------------------------------------------

    const top = element('div', 'bm-slips-top');
    top.appendChild(element('div', 'bm-slips-title', 'Time slips'));
    top.appendChild(element('div', 'bm-slips-count',
      slips.length === 1 ? '1 slip' : `${slips.length} slips`));

    const closeButton = element('button', 'bm-slips-close');
    closeButton.type = 'button';
    closeButton.setAttribute('aria-label', 'Close the time slips');
    closeButton.addEventListener('click', () => close());
    top.appendChild(closeButton);

    panel.appendChild(top);

    // ---- a slip for every run --------------------------------------------

    const list = element('div', 'bm-slips-list');

    if (slips.length === 0) {
      list.appendChild(element('div', 'bm-slips-empty',
        'Nothing has been run yet. The tower prints a slip for every run down the strip.'));
    }

    for (const slip of slips) {
      const row = element('div', 'bm-slips-row');

      const info = element('div', 'bm-slips-info');
      info.appendChild(element('div', 'bm-slips-car', slip.car || 'A car from the shop'));
      info.appendChild(element('div', 'bm-slips-detail', typeof slip.reaction === 'number'
        ? `Reaction ${slip.reaction.toFixed(2)}s`
        : 'No reaction · went off the line on the green'));

      // A run on the night the engines were sealed is read with the note on it.
      if (slip.sealed) {
        info.appendChild(element('div', 'bm-slips-detail',
          'Sealed engine · nothing fitted that night'));
      }

      // What the car and the driver came to on the scales before the run.
      if (slip.weight > 0) {
        info.appendChild(element('div', 'bm-slips-detail',
          `${slip.weight.toLocaleString('en-US')} kg on the scales`));
      }
      row.appendChild(info);

      const numbers = element('div', 'bm-slips-numbers');
      numbers.appendChild(element('div', 'bm-slips-clock', `${slip.time.toFixed(2)}s`));

      // The split at sixty feet off the line, read beside the clock.
      if (slip.sixty > 0) {
        numbers.appendChild(element('div', 'bm-slips-trap',
          `60 ft ${slip.sixty.toFixed(2)}s`));
      }

      numbers.appendChild(element('div', 'bm-slips-trap',
        slip.trap > 0 ? `${slip.trap} km/h` : '—'));
      numbers.appendChild(element('div', `bm-slips-gap${typeof slip.gap === 'number' && slip.gap < -0.005 ? ' is-behind' : ''}`,
        gapString(slip.gap)));
      row.appendChild(numbers);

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
