// The call log in the garage: every call made on the radio.
//
// Newest first, a row a call: the channel it was made on and the car that
// answered on the left, what they said on the radio in the middle, and the night
// and the hour of it on the right, the newest of them lit gold. The bottom of the
// log carries what the week has come to across the three channels and which of
// them was used most.

import * as progress from '../game/progress.js';

const NIGHTS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

// The channels, with the symbol each one is read by, as the radio board names them.
const CHANNELS = [
  { name: 'The shop', icon: 'wrench' },
  { name: 'The strip', icon: 'flag' },
  { name: 'The harbour', icon: 'wind' }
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

/// The night a call was made on, as the city names its nights.
function nightName(night) {
  return `${NIGHTS[Math.abs(Math.round(night)) % NIGHTS.length]} night`;
}

/// The hour a call was made at, read on a twelve-hour face.
function hourString(hour) {
  const whole = ((Math.round(hour) % 24) + 24) % 24;
  const face = whole % 12 === 0 ? 12 : whole % 12;

  return `${face}:00 ${whole < 12 ? 'AM' : 'PM'}`;
}

function countText(count, one, many) {
  if (count <= 0) return `No ${many}`;
  return count === 1 ? `1 ${one}` : `${count} ${many}`;
}

export function showCallLog({ state, onClose }) {
  const log = progress.callLog(state);

  const panel = element('div', 'bm-calls');

  // ---- the top bar --------------------------------------------------------

  const top = element('div', 'bm-calls-top');
  top.appendChild(element('div', 'bm-calls-title', 'The calls'));
  top.appendChild(element('div', 'bm-calls-cash', money(state.cash)));

  const closeButton = element('button', 'bm-calls-close');
  closeButton.type = 'button';
  closeButton.setAttribute('aria-label', 'Close the call log');
  closeButton.addEventListener('click', () => close());
  top.appendChild(closeButton);

  panel.appendChild(top);

  // ---- a row a call, the newest at the top --------------------------------

  const list = element('div', 'bm-calls-list');

  if (log.calls.length === 0) {
    list.appendChild(element('div', 'bm-calls-empty',
      'The set has been quiet. Every call made on the radio is written here.'));
  }

  log.calls.forEach((row, index) => {
    const line = element('div', `bm-calls-row${index === 0 ? ' is-new' : ''}`);
    const channel = CHANNELS[row.channel];

    // The channel it was made on, and the car that answered.
    const who = element('div', 'bm-calls-who');

    const symbol = element('span', 'bm-calls-icon');
    symbol.style.backgroundImage = `var(--icon-${channel.icon})`;
    who.appendChild(symbol);

    const names = element('div', 'bm-calls-names');
    names.appendChild(element('div', 'bm-calls-channel', channel.name));
    names.appendChild(element('div', 'bm-calls-car', row.car));
    who.appendChild(names);

    line.appendChild(who);

    // What they said on the radio, as it was heard on the ticker.
    line.appendChild(element('div', 'bm-calls-said', row.said || 'Nothing was said.'));

    // The night and the hour it was made at.
    const when = element('div', 'bm-calls-when');
    when.appendChild(element('div', 'bm-calls-hour', hourString(row.hour)));
    when.appendChild(element('div', 'bm-calls-night', nightName(row.night)));
    line.appendChild(when);

    list.appendChild(line);
  });

  panel.appendChild(list);

  // ---- what the week has come to ------------------------------------------

  panel.appendChild(element('div', 'bm-calls-foot',
    `${countText(log.weekCalls, 'call', 'calls')} this week · `
      + (log.most === null ? 'no channel used yet' : `${CHANNELS[log.most].name} most used`)));

  document.getElementById('hud').appendChild(panel);

  function close() {
    panel.remove();
    if (onClose) onClose();
  }

  return { close, primary: close };
}
