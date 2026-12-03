// The night market on Crenshaw.
//
// The stalls as they stand on the night the market is on: what each one sells,
// what it wants for it and how many it has left. A part bought here is bolted
// straight onto the car being driven, under the shop's price.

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

export function showNightMarket({ state, onBuy, onClose }) {
  const panel = element('div', 'bm-market');
  hud().appendChild(panel);

  const render = () => {
    panel.replaceChildren();

    const market = progress.marketStalls(state);

    // ---- the top bar -----------------------------------------------------

    const top = element('div', 'bm-market-top');
    top.appendChild(element('div', 'bm-market-title', 'Night market'));
    top.appendChild(element('div', 'bm-market-cash', money(state.cash)));

    const closeButton = element('button', 'bm-market-close');
    closeButton.type = 'button';
    closeButton.setAttribute('aria-label', 'Close the night market');
    closeButton.addEventListener('click', () => close());
    top.appendChild(closeButton);

    panel.appendChild(top);

    // ---- the stalls ------------------------------------------------------

    const list = element('div', 'bm-market-list');
    let saving = 0;

    for (const stall of progress.MARKET_STALLS) {
      const left = market.stock[stall.key] ?? 0;
      const price = progress.marketPrice(state, stall.key);
      const shop = progress.shopPartPrice(state, stall.key);
      const atTop = price === 0;

      if (!atTop && left > 0) saving += shop - price;

      const row = element('div', `bm-market-row${left <= 0 || atTop ? ' is-out' : ''}`);

      const info = element('div', 'bm-market-info');
      info.appendChild(element('div', 'bm-market-name', stall.name));
      info.appendChild(element('div', 'bm-market-shop',
        atTop ? 'Already at the top' : `Shop ${money(shop)}`));
      row.appendChild(info);

      const middle = element('div', 'bm-market-stock');
      middle.appendChild(element('div', 'bm-market-price', atTop ? '—' : money(price)));
      middle.appendChild(element('div', 'bm-market-left',
        left <= 0 ? 'Sold out' : left === 1 ? '1 left' : `${left} left`));
      row.appendChild(middle);

      if (left <= 0 || atTop) {
        row.appendChild(element('span', 'bm-badge', left <= 0 ? 'SOLD' : 'TOP'));
      } else {
        const buy = element('button', 'bm-btn small', 'Buy it');
        buy.type = 'button';
        buy.setAttribute('aria-label', `Buy the ${stall.name} for ${money(price)}`);
        buy.disabled = state.cash < price || progress.partsSealed(state);
        buy.addEventListener('click', () => {
          if (!progress.buyMarketPart(state, stall.key)) return;
          if (onBuy) onBuy();
          render();
        });
        row.appendChild(buy);
      }

      list.appendChild(row);
    }

    panel.appendChild(list);

    // The stalls wait while the engines of the city are sealed for the night.
    if (progress.partsSealed(state)) {
      panel.appendChild(element('div', 'bm-market-foot',
        'Engines sealed tonight · parts wait until the next night'));
    }

    // ---- the night it is on ----------------------------------------------

    const foot = element('div', 'bm-market-foot',
      `${NIGHTS[progress.MARKET_NIGHT]} night · saves ${money(saving)} on the shop`);
    panel.appendChild(foot);
  };

  render();

  function close() {
    panel.remove();
    if (onClose) onClose();
  }

  return { close, primary: close };
}
