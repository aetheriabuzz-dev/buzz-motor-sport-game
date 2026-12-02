// The shop daybook: the customer cars brought in needing work.
//
// A job names the work, what the parts cost and what the customer pays for it.
// Taking it pays for the parts out of the player's own pocket and puts the car
// in the bay; the fee comes in when the work is fitted in the garage. A race run
// is a day, so a car left in the bay can run out of days and walk.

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

function daysLabel(job) {
  if (job.status === 'done') return 'Paid up';
  if (job.status === 'lost') return 'Walked off';
  if (job.status === 'taken') return job.days === 1 ? 'Last day' : `${job.days} days left`;
  return `Deadline ${job.days} days`;
}

export function showDaybook({ state, onTake, onClose }) {
  const panel = element('div', 'bm-daybook');
  hud().appendChild(panel);

  const render = () => {
    panel.replaceChildren();

    const jobs = progress.daybookJobs(state);

    // ---- the top bar -----------------------------------------------------

    const top = element('div', 'bm-daybook-top');
    top.appendChild(element('div', 'bm-daybook-title', 'Daybook'));
    top.appendChild(element('div', 'bm-daybook-cash', money(state.cash)));

    const closeButton = element('button', 'bm-daybook-close');
    closeButton.type = 'button';
    closeButton.setAttribute('aria-label', 'Close the daybook');
    closeButton.addEventListener('click', () => close());
    top.appendChild(closeButton);

    panel.appendChild(top);

    // ---- the customer cars ------------------------------------------------

    const list = element('div', 'bm-daybook-list');
    let total = 0;

    for (const job of jobs) {
      const seen = job.status === 'done' || job.status === 'lost';
      if (!seen) total += job.fee;

      const row = element('div', `bm-daybook-row is-${job.status}`);

      const left = element('div', 'bm-daybook-left');
      left.appendChild(element('div', 'bm-daybook-car', job.car));
      left.appendChild(element('div', 'bm-daybook-customer', job.customer));
      row.appendChild(left);

      const work = element('div', 'bm-daybook-work');
      work.appendChild(element('div', 'bm-daybook-job', job.work));
      work.appendChild(element('div', 'bm-daybook-parts', `Parts ${money(job.parts)}`));
      row.appendChild(work);

      const right = element('div', 'bm-daybook-right');
      right.appendChild(element('div', 'bm-daybook-fee', money(job.fee)));
      right.appendChild(element('div', 'bm-daybook-days', daysLabel(job)));
      row.appendChild(right);

      if (job.status === 'open') {
        const take = element('button', 'bm-btn small', 'Take it');
        take.type = 'button';
        take.setAttribute('aria-label', `Take ${job.customer}'s ${job.work} for ${money(job.fee)}`);
        take.disabled = state.cash < job.parts;
        take.addEventListener('click', () => {
          if (onTake(job.id)) render();
        });
        row.appendChild(take);
      } else if (job.status === 'taken') {
        row.appendChild(element('span', 'bm-badge', 'In the bay'));
      } else if (job.status === 'done') {
        row.appendChild(element('span', 'bm-badge', 'Paid'));
      } else {
        row.appendChild(element('span', 'bm-badge', 'Walked'));
      }

      list.appendChild(row);
    }

    panel.appendChild(list);

    // ---- what the open work is worth --------------------------------------

    const foot = element('div', 'bm-daybook-foot',
      `Open work pays ${money(total)} · a race run is a day`);
    panel.appendChild(foot);
  };

  render();

  function close() {
    panel.remove();
    if (onClose) onClose();
  }

  return { close, primary: close };
}
