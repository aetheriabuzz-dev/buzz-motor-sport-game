// The practice tree in the garage.
//
// A little tree on its pole with three bulbs: the amber ones light as it counts
// down and the green drops, and the player lets the two-step off on the green.
// The reaction off the green is read after every drop and the quickest of the
// last ten is kept with the career, so a launch can be practised between races
// without a car on the line at the strip. It can be switched to a pro tree, where
// all three ambers drop together and the green comes a moment later.

import * as progress from '../game/progress.js';

// The part of the chip the two-step is let off at, as the crew chief calls it.
const REVS = 0.85;

// How long the tree waits before it counts down, how long each bulb takes on
// the way to the green, how long the green is left standing without a press,
// and how long after a drop the tree counts down again.
const ARM = 0.9;
const BULB = 0.45;
const GREEN = BULB * 3;
const STAND = 1.5;
const REARM = 0.8;

// The green on a pro tree: a moment after the three ambers have dropped
// together, so there is no countdown to follow.
const PRO_GREEN = 0.4;

const hud = () => document.getElementById('hud');

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

/// A reaction to a hundredth of a second, with a minus for a drop that went
/// under the green early.
function seconds(reaction) {
  return `${reaction < 0 ? '−' : ''}${Math.abs(reaction).toFixed(2)}s`;
}

export function showPracticeTree({ state, onClose }) {
  const panel = element('div', 'bm-tree');

  // ---- the top bar -------------------------------------------------------

  const top = element('div', 'bm-tree-top');
  top.appendChild(element('div', 'bm-tree-title', 'The practice tree'));

  const closeButton = element('button', 'bm-tree-close');
  closeButton.type = 'button';
  closeButton.setAttribute('aria-label', 'Close the practice tree');
  closeButton.addEventListener('click', () => close());
  top.appendChild(closeButton);

  panel.appendChild(top);

  // ---- the tree on its pole ----------------------------------------------

  const stage = element('div', 'bm-tree-stage');
  const pole = element('div', 'bm-tree-pole');

  const bulbs = [];
  for (let i = 0; i < 3; i += 1) {
    const bulb = element('div', `bm-tree-bulb${i < 2 ? ' is-amber' : ' is-green'}`);
    bulbs.push(bulb);
    pole.appendChild(bulb);
  }

  stage.appendChild(pole);
  panel.appendChild(stage);

  // ---- the button, with the readouts beside it ---------------------------

  const row = element('div', 'bm-tree-row');

  // The tree is switched between the sportsman tree and a pro tree here.
  const mode = element('button', 'bm-btn small', 'Sportsman tree');
  mode.type = 'button';
  mode.setAttribute('aria-label', 'Switch the practice tree to a pro tree');
  mode.addEventListener('click', () => {
    if (dropping) return;

    pro = !pro;
    mode.textContent = pro ? 'Pro tree' : 'Sportsman tree';
    arm();
  });
  row.appendChild(mode);

  const button = element('button', 'bm-btn primary', 'Let the revs off');
  button.type = 'button';
  button.classList.add('bm-tree-btn');
  row.appendChild(button);

  const readout = (label) => {
    const block = element('div', 'bm-tree-side');
    block.appendChild(element('div', 'bm-tree-label', label));

    const value = element('div', 'bm-tree-value', '—');
    block.appendChild(value);
    return { block, value };
  };

  const last = readout('Last drop');
  const best = readout('Quickest of the ten');

  const sides = element('div', 'bm-tree-sides');
  sides.appendChild(last.block);
  sides.appendChild(best.block);
  row.appendChild(sides);

  panel.appendChild(row);

  // ---- the line along the bottom -----------------------------------------

  const foot = element('div', 'bm-tree-foot');
  panel.appendChild(foot);

  hud().appendChild(panel);

  // ---- the drop ----------------------------------------------------------

  const timers = [];

  let start = 0;
  let greenTime = GREEN;
  let pro = false;
  let dropping = false;
  let closed = false;

  function wait(seconds, run) {
    timers.push(window.setTimeout(run, seconds * 1000));
  }

  function clearTimers() {
    for (const id of timers) clearTimeout(id);
    timers.length = 0;
  }

  function arm() {
    if (closed) return;

    clearTimers();
    wait(ARM, drop);
  }

  function drop() {
    if (closed) return;

    clearTimers();

    for (const bulb of bulbs) bulb.classList.remove('is-lit');

    start = performance.now();
    dropping = true;

    // The pro tree drops all three ambers together and the green a moment later,
    // so there is no countdown to follow; the sportsman tree counts one at a
    // time. Either way the reaction is read off the green.
    greenTime = pro ? PRO_GREEN : GREEN;

    wait(pro ? 0 : BULB, () => light(0));
    wait(pro ? 0 : BULB * 2, () => light(1));
    wait(greenTime, () => light(2));
    wait(greenTime + STAND, miss);
  }

  function light(index) {
    const bulb = bulbs[index];
    if (bulb) bulb.classList.add('is-lit');
  }

  function press() {
    if (!dropping) return;

    const elapsed = (performance.now() - start) / 1000;
    dropping = false;
    clearTimers();

    // A press before the green has gone off early: a red light, and the drop is
    // read with a minus, as the time it went under the green by.
    measure(Math.round((elapsed - greenTime) * 100) / 100);
  }

  function miss() {
    // The green has stood too long: the drop is not read, and the tree counts
    // down again from nothing.
    dropping = false;
    arm();
  }

  function measure(reaction) {
    progress.addPracticeDrop(state, reaction);
    read();

    if (closed) return;

    clearTimers();
    wait(REARM, arm);
  }

  function read() {
    const tree = progress.practiceTree(state);

    if (tree.last === null) {
      last.value.textContent = '—';
      last.value.style.color = 'rgba(247, 241, 255, 0.6)';
    } else {
      last.value.textContent = seconds(tree.last);
      last.value.style.color = tree.last < 0 ? '#ff8a6a' : '#ffd479';
    }

    if (tree.best === null) {
      best.value.textContent = '—';
      best.value.style.color = 'rgba(247, 241, 255, 0.6)';
    } else {
      best.value.textContent = seconds(tree.best);
      best.value.style.color = '#ffd479';
    }

    const left = Math.max(0, tree.total - tree.kept);
    foot.textContent = `${left === 1 ? '1 drop' : `${left} drops`} left in the ten · `
      + `let it off at ${Math.round(REVS * 100)} on the two-step`;
  }

  // ---- the button and the keys -------------------------------------------

  button.addEventListener('click', () => press());

  function onKeyDown(event) {
    if (event.code === 'Space' || event.code === 'Enter') {
      event.preventDefault();
      press();
      return;
    }

    if (event.code === 'Escape') {
      event.preventDefault();
      close();
    }
  }

  window.addEventListener('keydown', onKeyDown);

  function close() {
    if (closed) return;
    closed = true;

    clearTimers();
    window.removeEventListener('keydown', onKeyDown);

    panel.remove();
    if (onClose) onClose();
  }

  read();
  arm();

  return { close, primary: press };
}
