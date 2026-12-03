// Tonight in Compton: what is on in the city this night.
//
// A board opened from the garage that reads the night's doings a row at a time —
// the picture at the drive-in and the late showing after it, the regulars' cruise
// on Crenshaw, the night market, the diner and the strip — with what it is, where
// it is, how long it runs for and a way to be taken to it. What is not on tonight
// is greyed out with the night it comes back, and the bottom carries the night of
// the week and how many of them are still on.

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

export function showNightlife({ state, rows, night, onTake, onClose }) {
  const panel = element('div', 'bm-night');

  // ---- the top bar --------------------------------------------------------

  const top = element('div', 'bm-night-top');
  top.appendChild(element('div', 'bm-night-title', 'Tonight in Compton'));
  top.appendChild(element('div', 'bm-night-cash', money(state.cash)));

  const closeButton = element('button', 'bm-night-close');
  closeButton.type = 'button';
  closeButton.setAttribute('aria-label', 'Close the nightlife board');
  closeButton.addEventListener('click', () => close());
  top.appendChild(closeButton);

  panel.appendChild(top);

  // ---- a row for everything the city has on -------------------------------

  const list = element('div', 'bm-night-list');
  let stillOn = 0;

  for (const row of rows) {
    if (row.on) stillOn += 1;

    const line = element('div', `bm-night-row${row.on ? '' : ' is-off'}`);

    const symbol = element('span', 'bm-night-icon');
    symbol.style.backgroundImage = `var(--icon-${row.icon})`;
    line.appendChild(symbol);

    const info = element('div', 'bm-night-info');
    info.appendChild(element('div', 'bm-night-name', row.name));
    info.appendChild(element('div', 'bm-night-where', row.where));
    line.appendChild(info);

    const middle = element('div', 'bm-night-doings');
    middle.appendChild(element('div', 'bm-night-what', row.what));
    middle.appendChild(element('div', 'bm-night-when', row.when));
    line.appendChild(middle);

    if (row.on) {
      const take = element('button', 'bm-btn small', 'Take me there');
      take.type = 'button';
      take.setAttribute('aria-label', `Be taken to ${row.name}`);
      take.addEventListener('click', () => {
        if (onTake) onTake(row.key);
      });
      line.appendChild(take);
    } else {
      line.appendChild(element('span', 'bm-night-back', row.back ?? 'Another night'));
    }

    list.appendChild(line);
  }

  panel.appendChild(list);

  // ---- the night of the week, and what is left of it ----------------------

  const day = NIGHTS[night.index] ?? 'Tonight';
  panel.appendChild(element('div', 'bm-night-foot',
    `${day} night · ${stillOn} of ${rows.length} still on`));

  document.getElementById('hud').appendChild(panel);

  function close() {
    panel.remove();
    if (onClose) onClose();
  }

  return { close, primary: close };
}
