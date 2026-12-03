// The pumps on the strip.
//
// What the station sells: a fill of the tank and a fresh set of tyres, what each
// one comes to on the night it is, and what is in the tank and left of the
// tyres. Both are paid for here and go on the week's page.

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

export function showFuelCard({ state, getFuel, getTyres, getCan, getSpare, wet, onBuy, onClose }) {
  const panel = element('div', 'bm-fuel');
  hud().appendChild(panel);

  const render = () => {
    panel.replaceChildren();

    const fuel = getFuel();
    const tyres = getTyres();
    const fill = progress.fillPrice(fuel, wet);
    const rubber = progress.tyrePrice(wet);

    // ---- the top bar -----------------------------------------------------

    const top = element('div', 'bm-fuel-top');
    top.appendChild(element('div', 'bm-fuel-title', 'Fuel & tyres'));
    top.appendChild(element('div', 'bm-fuel-cash', money(state.cash)));

    const closeButton = element('button', 'bm-fuel-close');
    closeButton.type = 'button';
    closeButton.setAttribute('aria-label', 'Close the pumps');
    closeButton.addEventListener('click', () => close());
    top.appendChild(closeButton);

    panel.appendChild(top);

    // ---- what is on sale -------------------------------------------------

    const list = element('div', 'bm-fuel-list');

    // The tank, and what a fill of it comes to.
    const tank = element('div', `bm-fuel-row${fill <= 0 ? ' is-out' : ''}`);

    const tankInfo = element('div', 'bm-fuel-info');
    tankInfo.appendChild(element('div', 'bm-fuel-name', 'Tank'));
    tankInfo.appendChild(element('div', 'bm-fuel-detail',
      fill <= 0 ? 'Full to the cap' : 'A fill of the tank'));
    tank.appendChild(tankInfo);

    const tankState = element('div', 'bm-fuel-state');
    tankState.appendChild(element('div', 'bm-fuel-price',
      `${Math.round(fuel * 100)}%`));
    tankState.appendChild(element('div', 'bm-fuel-tag',
      fill <= 0 ? 'Full' : money(fill)));
    tank.appendChild(tankState);

    if (fill <= 0) {
      tank.appendChild(element('span', 'bm-badge', 'FULL'));
    } else {
      const buyFill = element('button', 'bm-btn small', 'Fill it');
      buyFill.type = 'button';
      buyFill.setAttribute('aria-label', `Fill the tank for ${money(fill)}`);
      buyFill.disabled = state.cash < fill;
      buyFill.addEventListener('click', () => {
        if (!progress.buyFill(state, getFuel(), wet)) return;
        if (onBuy) onBuy('fill', fill);
        render();
      });
      tank.appendChild(buyFill);
    }

    list.appendChild(tank);

    // The tyres, and what a fresh set comes to.
    const rubberRow = element('div', `bm-fuel-row${state.cash < rubber ? ' is-out' : ''}`);

    const rubberInfo = element('div', 'bm-fuel-info');
    rubberInfo.appendChild(element('div', 'bm-fuel-name', 'Tyres'));
    rubberInfo.appendChild(element('div', 'bm-fuel-detail', 'A fresh set of rubber'));
    rubberRow.appendChild(rubberInfo);

    const rubberState = element('div', 'bm-fuel-state');
    rubberState.appendChild(element('div', 'bm-fuel-price',
      `${Math.round(tyres * 100)}%`));
    rubberState.appendChild(element('div', 'bm-fuel-tag', money(rubber)));
    rubberRow.appendChild(rubberState);

    const buyTyres = element('button', 'bm-btn small', 'Fit them');
    buyTyres.type = 'button';
    buyTyres.setAttribute('aria-label', `Fit fresh tyres for ${money(rubber)}`);
    buyTyres.disabled = state.cash < rubber;
    buyTyres.addEventListener('click', () => {
      if (!progress.buyTyres(state, wet)) return;
      if (onBuy) onBuy('tyres', rubber);
      render();
    });
    rubberRow.appendChild(buyTyres);

    list.appendChild(rubberRow);

    // A tank of 100 octane, for one pass: the pumps sell it beside a fill and a
    // fresh set of tyres, and it burns through faster down the stretch.
    const octane = progress.raceFuelPrice(wet);

    const raceRow = element('div',
      `bm-fuel-row${state.cash < octane ? ' is-out' : ''}`);

    const raceInfo = element('div', 'bm-fuel-info');
    raceInfo.appendChild(element('div', 'bm-fuel-name', 'Race fuel'));
    raceInfo.appendChild(element('div', 'bm-fuel-detail',
      `${progress.RACE_OCTANE} octane · one pass`));
    raceRow.appendChild(raceInfo);

    const raceState = element('div', 'bm-fuel-state');
    raceState.appendChild(element('div', 'bm-fuel-price', `${progress.RACE_OCTANE}`));
    raceState.appendChild(element('div', 'bm-fuel-tag', money(octane)));
    raceRow.appendChild(raceState);

    const buyRace = element('button', 'bm-btn small', 'Fill it');
    buyRace.type = 'button';
    buyRace.setAttribute('aria-label',
      `Fill the tank with ${progress.RACE_OCTANE} octane for ${money(octane)}`);
    buyRace.disabled = state.cash < octane;
    buyRace.addEventListener('click', () => {
      if (!progress.buyRaceFuel(state, wet)) return;
      if (onBuy) onBuy('race', octane);
      render();
    });
    raceRow.appendChild(buyRace);

    list.appendChild(raceRow);

    // The jerry can, for the boot.
    const can = getCan ? getCan() : 'none';
    const canCost = progress.canPrice();
    const carried = can === 'full';

    const canRow = element('div',
      `bm-fuel-row${carried || state.cash < canCost ? ' is-out' : ''}`);

    const canInfo = element('div', 'bm-fuel-info');
    canInfo.appendChild(element('div', 'bm-fuel-name', 'Jerry can'));
    canInfo.appendChild(element('div', 'bm-fuel-detail',
      carried ? 'Already in the boot'
        : can === 'empty' ? 'A full one comes with a fill' : 'A can for the boot'));
    canRow.appendChild(canInfo);

    const canState = element('div', 'bm-fuel-state');
    canState.appendChild(element('div', 'bm-fuel-price',
      carried ? '—' : money(canCost)));
    canState.appendChild(element('div', 'bm-fuel-tag',
      carried ? 'In the boot' : 'One can'));
    canRow.appendChild(canState);

    if (carried) {
      canRow.appendChild(element('span', 'bm-badge', 'IN BOOT'));
    } else {
      const buyCan = element('button', 'bm-btn small', 'Buy one');
      buyCan.type = 'button';
      buyCan.setAttribute('aria-label', `Buy a jerry can for ${money(canCost)}`);
      buyCan.disabled = state.cash < canCost;
      buyCan.addEventListener('click', () => {
        if (!progress.buyCan(state)) return;
        if (onBuy) onBuy('can', canCost);
        render();
      });
      canRow.appendChild(buyCan);
    }

    list.appendChild(canRow);

    // The spare set, for the boot, for a tyre that lets go on a pass.
    const spare = getSpare ? !!getSpare() : false;
    const spareCost = progress.sparePrice(wet);

    const spareRow = element('div',
      `bm-fuel-row${spare || state.cash < spareCost ? ' is-out' : ''}`);

    const spareInfo = element('div', 'bm-fuel-info');
    spareInfo.appendChild(element('div', 'bm-fuel-name', 'Spare set'));
    spareInfo.appendChild(element('div', 'bm-fuel-detail',
      spare ? 'Already in the boot' : 'A spare set for the boot'));
    spareRow.appendChild(spareInfo);

    const spareState = element('div', 'bm-fuel-state');
    spareState.appendChild(element('div', 'bm-fuel-price',
      spare ? '—' : money(spareCost)));
    spareState.appendChild(element('div', 'bm-fuel-tag',
      spare ? 'In the boot' : 'One set'));
    spareRow.appendChild(spareState);

    if (spare) {
      spareRow.appendChild(element('span', 'bm-badge', 'IN BOOT'));
    } else {
      const buySpare = element('button', 'bm-btn small', 'Buy it');
      buySpare.type = 'button';
      buySpare.setAttribute('aria-label', `Buy a spare set for ${money(spareCost)}`);
      buySpare.disabled = state.cash < spareCost;
      buySpare.addEventListener('click', () => {
        if (!progress.buySpare(state, wet)) return;
        if (onBuy) onBuy('spare', spareCost);
        render();
      });
      spareRow.appendChild(buySpare);
    }

    list.appendChild(spareRow);

    panel.appendChild(list);

    // ---- what the night does to the price --------------------------------

    const foot = element('div', 'bm-fuel-foot', wet > 0.15
      ? 'Rain · fuel and tyres are dearer tonight'
      : 'Dry night · the rain puts both up');
    panel.appendChild(foot);
  };

  render();

  function close() {
    panel.remove();
    if (onClose) onClose();
  }

  return { close, primary: close };
}
