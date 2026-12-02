// The shop's ledger of the week: what the racing and the shop work paid, and
// what went back out on parts, paint, repairs, fines and the yard.
//
// One page per week. It is started again when the calendar turns the week over,
// so the sheet is always the week the player is in.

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

/// Money that came in reads with a plus, money that went out with a minus, and
/// a line nothing happened on reads as a dash.
function signed(line) {
  const amount = Math.round(line.amount);
  if (amount === 0) return '—';
  return `${line.flow === 'in' ? '+' : '−'}${money(amount)}`;
}

export function showLedger({ state, onClose }) {
  const book = progress.ledgerLines(state);

  const panel = element('div', 'bm-ledger');

  // ---- the top bar -------------------------------------------------------

  const top = element('div', 'bm-ledger-top');
  top.appendChild(element('div', 'bm-ledger-title', 'Ledger'));
  top.appendChild(element('div', 'bm-ledger-cash', money(state.cash)));

  const closeButton = element('button', 'bm-ledger-close');
  closeButton.type = 'button';
  closeButton.setAttribute('aria-label', 'Close the ledger');
  closeButton.addEventListener('click', () => close());
  top.appendChild(closeButton);

  panel.appendChild(top);
  panel.appendChild(element('div', 'bm-ledger-week', `Week ${book.week + 1}`));

  // ---- every line of the week --------------------------------------------

  const list = element('div', 'bm-ledger-list');

  for (const line of book.lines) {
    const row = element('div', `bm-ledger-row${line.amount === 0 ? ' is-empty' : ''}`);

    const info = element('div', 'bm-ledger-info');
    info.appendChild(element('div', 'bm-ledger-name', line.name));
    info.appendChild(element('div', 'bm-ledger-detail', line.detail));
    row.appendChild(info);

    row.appendChild(element('div', `bm-ledger-amount is-${line.flow}`, signed(line)));
    list.appendChild(row);
  }

  panel.appendChild(list);

  // ---- what the week came to ---------------------------------------------

  const up = book.total >= 0;
  const foot = element('div', 'bm-ledger-foot');
  foot.appendChild(element('div', 'bm-ledger-foot-label', up ? 'The week is up' : 'The week is down'));
  foot.appendChild(element('div', `bm-ledger-total${up ? '' : ' is-down'}`,
    `${up ? '+' : '−'}${money(Math.abs(book.total))}`));

  panel.appendChild(foot);

  hud().appendChild(panel);

  function close() {
    panel.remove();
    if (onClose) onClose();
  }

  return { close, primary: close };
}
