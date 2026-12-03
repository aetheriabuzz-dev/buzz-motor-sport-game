// The crew's logbook in the garage: every thing they did out on the road.
//
// Newest first, the rows of one night kept together under its heading: the small
// symbol and what it was on the left, the place it happened in the middle, and the
// night and the hour on the right. The bottom carries what the week has come to
// across the fills, the cruisers they pulled over for and the laps ridden.

import * as progress from '../game/progress.js';

const NIGHTS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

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

/// The night a row happened in, as the city names its nights.
function nightName(night) {
  return `${NIGHTS[Math.abs(Math.round(night)) % NIGHTS.length]} night`;
}

/// An hour on the clock of the night, read on a twelve-hour face.
function hourString(hour) {
  const whole = ((Math.round(hour) % 24) + 24) % 24;
  const face = whole % 12 === 0 ? 12 : whole % 12;

  return `${face}:00 ${whole < 12 ? 'AM' : 'PM'}`;
}

function countText(count, one, many) {
  if (count <= 0) return `No ${many}`;
  return count === 1 ? `1 ${one}` : `${count} ${many}`;
}

export function showLogbook({ state, onClose }) {
  const book = progress.logBook(state);

  const panel = element('div', 'bm-logbook');
  hud().appendChild(panel);

  // ---- the top bar ---------------------------------------------------------

  const top = element('div', 'bm-logbook-top');
  top.appendChild(element('div', 'bm-logbook-title', 'The logbook'));
  top.appendChild(element('div', 'bm-logbook-night', nightName(book.week)));
  top.appendChild(element('div', 'bm-logbook-cash', money(state.cash)));

  const closeButton = element('button', 'bm-logbook-close');
  closeButton.type = 'button';
  closeButton.setAttribute('aria-label', 'Close the logbook');
  closeButton.addEventListener('click', () => close());
  top.appendChild(closeButton);

  panel.appendChild(top);

  // ---- a night of rows, the newest night at the top ------------------------

  const list = element('div', 'bm-logbook-list');

  if (book.entries.length === 0) {
    list.appendChild(element('div', 'bm-logbook-empty',
      'Nothing has been written yet. Every thing the crew do out on the road is written here.'));
  }

  for (const night of book.nights) {
    list.appendChild(element('div', 'bm-logbook-heading', nightName(night.night)));

    for (const row of night.rows) {
      const line = element('div', 'bm-logbook-row');

      // The symbol of the thing, and what it was.
      line.appendChild(element('div', 'bm-logbook-mark', row.mark));

      const info = element('div', 'bm-logbook-info');
      info.appendChild(element('div', 'bm-logbook-what', row.what));

      // What a fill came to, paid out of the crew's own pockets.
      if (row.cost > 0) {
        info.appendChild(element('div', 'bm-logbook-cost', `${money(row.cost)} a fill`));
      }
      line.appendChild(info);

      // The place it happened in.
      line.appendChild(element('div', 'bm-logbook-place', row.place));

      // The night and the hour it happened at.
      const when = element('div', 'bm-logbook-when');
      when.appendChild(element('div', 'bm-logbook-hour', hourString(row.hour)));
      when.appendChild(element('div', 'bm-logbook-day', nightName(row.night)));
      line.appendChild(when);

      list.appendChild(line);
    }
  }

  panel.appendChild(list);

  // ---- what the week has come to -------------------------------------------

  panel.appendChild(element('div', 'bm-logbook-foot',
    `${countText(book.fills, 'fill', 'fills')} · `
      + `${countText(book.pullOvers, 'cruiser', 'cruisers')} · `
      + `${countText(book.laps, 'lap', 'laps')} this week`));

  function close() {
    panel.remove();
    if (onClose) onClose();
  }

  return { close, primary: close };
}
