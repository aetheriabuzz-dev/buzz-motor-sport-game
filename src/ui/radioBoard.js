// The radio board in the garage: the set in the car, on three channels.
//
// A row a channel — the shop, the strip and the harbour — with its symbol and name
// on the left, the night it was last called up on in the middle, and how far the
// nearest of the crew is from it beside a small meter and two buttons — one that
// calls them up and puts the nearest car on the line at that channel, one that puts
// the set down and sends the two of them home under the shop door. The meter fills
// with how near they are, three bars full and lit gold within a street of it and
// dulled while they are all home, and a channel nobody has answered yet reads as
// never used. The bottom carries what the crew last said on the channel and how far
// back they were when they said it.

import * as progress from '../game/progress.js';
import { SHOP, DRIVE_IN } from '../game/city.js';
import { START } from '../game/dragStrip.js';

const NIGHTS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

// What counts as within a street of a channel, in metres: a row of the crew
// closer than this to it is lit gold.
const STREET = 45;

// How far off a channel the meter still reads, in metres: the crew stood at it
// fill all three bars and the bars fall away as they get further down the road.
const REACH = 180;

// The channels, and where each one stands on the road, so the board reads how
// far off the nearest of the crew is from the place it is called up at.
const CHANNELS = [
  { name: 'The shop', icon: 'wrench', x: SHOP.x, z: SHOP.front },
  { name: 'The strip', icon: 'flag', x: START.x, z: START.z },
  { name: 'The harbour', icon: 'wind', x: DRIVE_IN.x, z: DRIVE_IN.z }
];

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function money(value) {
  return `$${Math.round(value).toLocaleString('en-US')}`;
}

/// The night a channel was last called up on, as the city names its nights, or
/// that nobody has answered on it yet.
function nightName(night) {
  if (night === null || night === undefined) return 'Never used';
  return `${NIGHTS[Math.abs(Math.round(night)) % NIGHTS.length]} night`;
}

export function showRadioBoard({ state, crew, getLast, onCall, onHome, onClose }) {
  const panel = element('div', 'bm-radio');

  // What the crew last said on a channel, and how far back they were when they
  // said it, read at the bottom of the board.
  const lastLine = () => (getLast ? getLast() : '');

  // ---- the top bar --------------------------------------------------------

  const top = element('div', 'bm-radio-top');
  top.appendChild(element('div', 'bm-radio-title', 'The radio'));
  top.appendChild(element('div', 'bm-radio-cash', money(state.cash)));

  const closeButton = element('button', 'bm-radio-close');
  closeButton.type = 'button';
  closeButton.setAttribute('aria-label', 'Close the radio board');
  closeButton.addEventListener('click', () => close());
  top.appendChild(closeButton);

  panel.appendChild(top);

  // ---- how far the nearest of the crew is from a channel --------------------

  /// The distance from a channel to the nearest of the crew's cars out on the
  /// road, or null while they are all home under the shop door.
  const nearest = (channel) => {
    if (!crew || !crew.out) return null;

    let off = Infinity;
    for (const car of crew.cars) {
      if (!car.out) continue;
      off = Math.min(off, Math.hypot(car.x - channel.x, car.z - channel.z));
    }

    return off === Infinity ? null : off;
  };

  // ---- a row a channel ----------------------------------------------------

  const render = () => {
    const kept = panel.querySelector('.bm-radio-list');
    if (kept) kept.remove();

    const nights = progress.radioNights(state);
    const list = element('div', 'bm-radio-list');

    CHANNELS.forEach((channel, index) => {
      const night = nights[index];
      const off = nearest(channel);
      const near = off !== null && off <= STREET;
      const line = element('div', `bm-radio-row${near ? ' is-on' : ''}`);

      const symbol = element('span', 'bm-radio-icon');
      symbol.style.backgroundImage = `var(--icon-${channel.icon})`;
      line.appendChild(symbol);

      const info = element('div', 'bm-radio-info');
      info.appendChild(element('div', 'bm-radio-name', channel.name));
      info.appendChild(element('div', 'bm-radio-night', nightName(night)));
      line.appendChild(info);

      // How strong the set is on the channel: the bars are filled by how near
      // the crew are to the place it is called up at, lit gold within a street
      // of it and dulled while they are all home under the shop door.
      const bars = off === null
        ? 0
        : Math.ceil(Math.max(0, 1 - off / REACH) * 3);
      const meter = element('div', `bm-radio-meter${near ? ' is-near' : ''}`);
      meter.setAttribute('aria-label', `${channel.name}: ${bars} of 3 bars`);
      for (let bar = 0; bar < 3; bar += 1) {
        meter.appendChild(element('span', `bm-radio-bar${bar < bars ? ' is-lit' : ''}`));
      }
      line.appendChild(meter);

      // How far off the nearest of the crew is, or that they are all home.
      line.appendChild(element('div', 'bm-radio-back', off === null
        ? 'The crew are home'
        : `${Math.round(off)} m off`));

      // The two things the set does from the board: call them up on the channel,
      // or put the set down and send the two of them home under the shop door. A
      // crew already home has nothing to be sent home, so that button is dulled.
      const acts = element('div', 'bm-radio-acts');

      const call = element('button', 'bm-btn small', 'Call them up');
      call.type = 'button';
      call.setAttribute('aria-label', `Call the crew up on ${channel.name}`);
      call.addEventListener('click', () => {
        if (onCall) onCall(index);
      });
      acts.appendChild(call);

      const home = element('button', 'bm-btn small', 'Send them home');
      home.type = 'button';
      home.disabled = off === null;
      home.setAttribute('aria-label', `Send the crew home from ${channel.name}`);
      home.addEventListener('click', () => {
        if (onHome) onHome();
      });
      acts.appendChild(home);

      line.appendChild(acts);

      list.appendChild(line);
    });

    top.after(list);
  };

  render();

  // ---- what the crew last said on a channel --------------------------------

  const heard = element('div', 'bm-radio-foot',
    lastLine() || 'The set is quiet. Nobody has been called up tonight.');
  panel.appendChild(heard);

  document.getElementById('hud').appendChild(panel);

  function close() {
    panel.remove();
    if (onClose) onClose();
  }

  return {
    close,
    primary: close,
    /// A channel has been called up on: the rows and the bottom are written again
    /// with the night it was used and what the crew said on it.
    refresh: () => {
      heard.textContent = lastLine()
        || 'The set is quiet. Nobody has been called up tonight.';
      render();
    }
  };
}
