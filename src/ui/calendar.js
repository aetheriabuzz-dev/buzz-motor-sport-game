// The week's races, opened from the garage.
//
// Seven nights, each on one of the four routes with its own rival, its own
// reward and its own condition: a wet night, a midnight run, three laps of
// Crenshaw. A night already run is greyed out until the week comes round.

import * as progress from '../game/progress.js';
import { ROUTES } from '../game/city.js';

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

export function showCalendar({ state, onRace, onClose }) {
  const done = progress.calendarWeek(state);
  const week = Number(state.week) || 0;

  const panel = element('div', 'bm-calendar');

  // ---- the top bar -------------------------------------------------------

  const top = element('div', 'bm-calendar-top');
  top.appendChild(element('div', 'bm-calendar-title', 'This week'));
  top.appendChild(element('div', 'bm-calendar-cash', money(state.cash)));

  const closeButton = element('button', 'bm-calendar-close');
  closeButton.type = 'button';
  closeButton.setAttribute('aria-label', 'Close the calendar');
  closeButton.addEventListener('click', () => close());
  top.appendChild(closeButton);

  panel.appendChild(top);

  // ---- the seven nights --------------------------------------------------

  const list = element('div', 'bm-calendar-list');
  let total = 0;

  progress.CALENDAR.forEach((night, index) => {
    const ran = done[index] === true;
    total += night.reward;

    const row = element('div', `bm-calendar-row${ran ? ' is-done' : ''}`);

    const left = element('div', 'bm-calendar-left');
    left.appendChild(element('div', 'bm-calendar-day', night.day));

    const info = element('div', 'bm-calendar-info');
    const route = ROUTES[night.route];
    info.appendChild(element('div', 'bm-calendar-route',
      `${route ? route.name : 'The city'} · ${night.laps} laps`));
    info.appendChild(element('div', 'bm-calendar-rival', night.rival));
    left.appendChild(info);
    row.appendChild(left);

    const right = element('div', 'bm-calendar-right');
    right.appendChild(element('div', 'bm-calendar-reward', money(night.reward)));

    const note = element('div', 'bm-calendar-note');
    const mark = element('span', 'bm-calendar-note-icon');
    if (night.wet) mark.style.backgroundImage = 'var(--icon-droplet)';
    else if (night.night) mark.style.backgroundImage = 'var(--icon-moon)';
    note.appendChild(mark);
    note.appendChild(element('span', 'bm-calendar-note-text', night.note));
    right.appendChild(note);
    row.appendChild(right);

    if (ran) {
      row.appendChild(element('span', 'bm-badge', 'RAN'));
    } else {
      const go = element('button', 'bm-btn small', 'Race it');
      go.type = 'button';
      go.setAttribute('aria-label', `Race ${night.day} for ${money(night.reward)}`);
      go.addEventListener('click', () => onRace(index));
      row.appendChild(go);
    }

    list.appendChild(row);
  });

  panel.appendChild(list);

  // ---- what the week pays ------------------------------------------------

  const foot = element('div', 'bm-calendar-foot');
  foot.textContent = `Every night run pays ${money(total)} · week ${week + 1}`;
  panel.appendChild(foot);

  hud().appendChild(panel);

  function close() {
    panel.remove();
    if (onClose) onClose();
  }

  return { close, primary: close };
}
