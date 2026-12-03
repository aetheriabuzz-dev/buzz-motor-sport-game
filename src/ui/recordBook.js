// The grudge record book in the garage: every rung of the grudge ladder the
// shop has taken off.
//
// Newest first: the rival the rung was taken off, the stake that was on the line
// and the clock the run stopped at. A night the whole ladder was cleared is
// written in gold across the top of the book.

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

function timeString(seconds) {
  return `${seconds.toFixed(2)}s`;
}

/// The day a rung was taken, as the book reads it.
function dayString(at) {
  if (!at) return 'The book';

  const day = new Date(at);
  if (Number.isNaN(day.getTime())) return 'The book';

  return day.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function showRecordBook({ state, onClose }) {
  const book = progress.grudgeBook(state);

  const panel = element('div', 'bm-record');

  // ---- the top bar --------------------------------------------------------

  const top = element('div', 'bm-record-top');
  top.appendChild(element('div', 'bm-record-title', 'Record book'));
  top.appendChild(element('div', 'bm-record-count', book.entries.length === 1
    ? '1 rung taken'
    : `${book.entries.length} rungs taken`));

  const closeButton = element('button', 'bm-record-close');
  closeButton.type = 'button';
  closeButton.setAttribute('aria-label', 'Close the record book');
  closeButton.addEventListener('click', () => close());
  top.appendChild(closeButton);

  panel.appendChild(top);

  // ---- the night the whole ladder was cleared ------------------------------

  if (book.cleared > 0) {
    const cleared = element('div', 'bm-record-cleared');
    cleared.appendChild(element('div', 'bm-record-cleared-name',
      'The whole ladder was cleared'));

    const when = [];
    if (book.clearedWeek > 0) when.push(`week ${book.clearedWeek}`);
    if (book.cleared > 1) when.push(`${book.cleared} times`);

    cleared.appendChild(element('div', 'bm-record-cleared-when',
      when.length > 0 ? when.join(' · ') : 'written in gold'));

    panel.appendChild(cleared);
  }

  // ---- every rung taken off, newest first --------------------------------

  const list = element('div', 'bm-record-list');

  if (book.entries.length === 0) {
    list.appendChild(element('div', 'bm-record-empty',
      'No rung has been taken yet. Every rung won down the grudge ladder is written here.'));
  }

  for (const entry of book.entries) {
    const row = element('div', 'bm-record-row');

    const info = element('div', 'bm-record-info');
    info.appendChild(element('div', 'bm-record-rival', entry.name));
    info.appendChild(element('div', 'bm-record-when', dayString(entry.at)));
    row.appendChild(info);

    const numbers = element('div', 'bm-record-numbers');
    numbers.appendChild(element('div', 'bm-record-clock', timeString(entry.time)));
    numbers.appendChild(element('div', 'bm-record-stake',
      entry.stake > 0 ? `${money(entry.stake)} on the line` : 'Nothing on the line'));
    row.appendChild(numbers);

    list.appendChild(row);
  }

  panel.appendChild(list);

  hud().appendChild(panel);

  function close() {
    panel.remove();
    if (onClose) onClose();
  }

  return { close, primary: close };
}
