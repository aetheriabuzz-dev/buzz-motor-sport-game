// The swap meet in the car park beside the strip.
//
// The rows as they stand under the lamps on the meet's night: the car, what its
// owner wants for it and the part left on it. A car paid for blind comes out of
// the rows and joins the garage as the player's car, with the dents in it.

import * as progress from '../game/progress.js';

const hud = () => document.getElementById('hud');

const NIGHTS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function money(value) {
  return `$${Math.round(value).toLocaleString('en-US')}`;
}

export function showSwapMeet({ state, onBuy, onClose }) {
  const panel = element('div', 'bm-market');
  hud().appendChild(panel);

  const render = () => {
    panel.replaceChildren();

    const rows = progress.swapRows(state);
    const left = progress.swapLeft(state);

    // ---- the top bar -----------------------------------------------------

    const top = element('div', 'bm-market-top');
    top.appendChild(element('div', 'bm-market-title', 'The swap meet'));
    top.appendChild(element('div', 'bm-market-cash', money(state.cash)));

    const closeButton = element('button', 'bm-market-close');
    closeButton.type = 'button';
    closeButton.setAttribute('aria-label', 'Close the swap meet');
    closeButton.addEventListener('click', () => close());
    top.appendChild(closeButton);

    panel.appendChild(top);

    // ---- the rows --------------------------------------------------------

    const list = element('div', 'bm-market-list');

    for (const row of rows) {
      const at = element('div', `bm-market-row${row.sold ? ' is-out' : ''}`);

      const info = element('div', 'bm-market-info');
      info.appendChild(element('div', 'bm-market-name', row.car.name));
      info.appendChild(element('div', 'bm-market-shop',
        `${row.part.name} · level ${row.level} left on it`));
      at.appendChild(info);

      const middle = element('div', 'bm-market-stock');
      middle.appendChild(element('div', 'bm-market-price',
        row.sold ? '—' : money(row.want)));
      middle.appendChild(element('div', 'bm-market-left',
        row.sold ? 'Sold' : 'For sale'));
      at.appendChild(middle);

      if (row.sold) {
        at.appendChild(element('span', 'bm-badge', 'SOLD'));
      } else {
        const buy = element('button', 'bm-btn small', 'Buy it');
        buy.type = 'button';
        buy.setAttribute('aria-label',
          `Buy the ${row.car.name} for ${money(row.want)}, blind, as it stands`);
        buy.disabled = state.cash < row.want;
        buy.addEventListener('click', () => {
          if (!progress.buySwapCar(state, row.car.id)) return;
          if (onBuy) onBuy();
          render();
        });
        at.appendChild(buy);
      }

      list.appendChild(at);
    }

    panel.appendChild(list);

    // ---- the night it is on ----------------------------------------------

    const foot = left.left > 0
      ? `${NIGHTS[progress.SWAP_NIGHT]} night · ${left.left} cars left in the rows · cheapest ${money(left.cheapest)}`
      : `${NIGHTS[progress.SWAP_NIGHT]} night · every car in the rows is sold`;

    panel.appendChild(element('div', 'bm-market-foot', foot));
  };

  render();

  function close() {
    panel.remove();
    if (onClose) onClose();
  }

  return { close, primary: close };
}
