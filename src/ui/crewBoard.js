// The crew: the two cars that ride with the player, on one board.
//
// A row a car: the car and the paint it wears on the left with the night it last
// rode, the laps of the city it has followed and the farthest it has ever been
// left behind in the middle, and the shots taken with it in the album and what
// they fetched on the right. A light on the row calls it out of the shop's
// forecourt or sends it home, and the board is redrawn with it gone. The bottom
// carries what the two have come to together, and which of them has ridden most.

import * as progress from '../game/progress.js';

const NIGHTS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

// How many metres there are in a mile, so what the two have travelled behind the
// player is read on the board in miles.
const MILE = 1609;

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

/// The night a car last rode, as the city names its nights, or that it has never
/// been out on the road at all.
function nightName(night) {
  if (night === null || night === undefined) return 'Never ridden';
  return `${NIGHTS[Math.abs(Math.round(night)) % NIGHTS.length]} night`;
}

/// The shots taken with one of the two cars in the album, and what they were
/// worth to a buyer: a shot is kept against the car it was taken nearest.
function shotsWith(state, car) {
  const shots = progress.albumShots().filter(
    (shot) => shot.crew && shot.crewCar === car.index
  );

  return {
    count: shots.length,
    worth: shots.reduce((sum, shot) => sum + progress.shotWorth(state, shot), 0)
  };
}

function lapsText(laps) {
  if (laps <= 0) return 'No laps';
  return laps === 1 ? '1 lap' : `${laps} laps`;
}

export function showCrewBoard({ state, getCars, getRides, onLight, onRide, onPicture, picture, onClose }) {
  const panel = element('div', 'bm-crewboard');
  hud().appendChild(panel);

  const render = () => {
    panel.replaceChildren();

    const cars = getCars();

    // ---- the top bar -----------------------------------------------------

    const top = element('div', 'bm-crewboard-top');
    top.appendChild(element('div', 'bm-crewboard-title', 'The crew'));
    top.appendChild(element('div', 'bm-crewboard-cash', money(state.cash)));

    const closeButton = element('button', 'bm-crewboard-close');
    closeButton.type = 'button';
    closeButton.setAttribute('aria-label', 'Close the crew board');
    closeButton.addEventListener('click', () => close());
    top.appendChild(closeButton);

    panel.appendChild(top);

    // ---- a car a row -----------------------------------------------------

    const list = element('div', 'bm-crewboard-list');

    for (const car of cars) {
      const row = element('div', `bm-crewboard-row${car.out ? ' is-out' : ''}`);

      const info = element('div', 'bm-crewboard-info');

      const name = element('div', 'bm-crewboard-name');
      const swatch = element('span', 'bm-crewboard-swatch');
      swatch.style.background = car.colour;
      name.appendChild(swatch);
      name.appendChild(element('span', 'bm-crewboard-car', car.name));
      info.appendChild(name);

      info.appendChild(element('div', 'bm-crewboard-night', nightName(car.night)));
      row.appendChild(info);

      // How many laps of the city it has followed, and the farthest it has ever
      // been left behind.
      const follow = element('div', 'bm-crewboard-follow');
      follow.appendChild(element('div', 'bm-crewboard-laps', lapsText(car.laps)));
      follow.appendChild(element('div', 'bm-crewboard-farthest',
        `${Math.round(car.farthest)} m back`));
      row.appendChild(follow);

      // The shots taken with it in the album, and what they were worth.
      const shots = shotsWith(state, car);
      const side = element('div', 'bm-crewboard-shots');
      side.appendChild(element('div', 'bm-crewboard-count',
        shots.count === 0 ? 'No shots'
          : shots.count === 1 ? '1 shot' : `${shots.count} shots`));
      side.appendChild(element('div', 'bm-crewboard-worth',
        shots.count === 0 ? '—' : money(shots.worth)));
      row.appendChild(side);

      // The light: that car out of the forecourt, or home again.
      const light = element('button',
        `bm-crewboard-light${car.out ? ' is-home' : ''}`,
        car.out ? 'Home' : 'Call out');
      light.type = 'button';
      light.setAttribute('aria-label', car.out
        ? `Send the ${car.name} home to the shop`
        : `Call the ${car.name} out of the forecourt`);
      light.addEventListener('click', () => {
        if (onLight) onLight(car.index);
        render();
      });
      row.appendChild(light);

      list.appendChild(row);

      // The cars of the shop it can be put in: the one it rides in is lit gold,
      // and a car sitting in the impound yard cannot be picked.
      const rides = getRides ? getRides() : [];

      if (rides.length > 0) {
        const picker = element('div', 'bm-crewboard-rides');

        for (const ride of rides) {
          const picked = car.ride === ride.id;
          const chip = element('button',
            `bm-crewboard-ride${picked ? ' is-on' : ''}${ride.held ? ' is-held' : ''}`,
            ride.name);
          chip.type = 'button';
          chip.setAttribute('aria-label', ride.held
            ? `The ${ride.name} is in the yard and cannot be ridden in`
            : picked
              ? `Let the ${car.name} ride in the ${ride.name}`
              : `Put the ${car.name} in the ${ride.name}`);

          if (!ride.held) {
            chip.addEventListener('click', () => {
              if (onRide) onRide(car.index, ride.id);
              render();
            });
          }

          picker.appendChild(chip);
        }

        list.appendChild(picker);
      }
    }

    panel.appendChild(list);

    // ---- what the two have come to together -------------------------------

    let laps = 0;
    let travel = 0;
    let count = 0;
    let worth = 0;
    let most = null;

    for (const car of cars) {
      const shots = shotsWith(state, car);

      laps += car.laps;
      travel += car.travel;
      count += shots.count;
      worth += shots.worth;

      if (!most || car.travel > most.travel) most = car;
    }

    panel.appendChild(element('div', 'bm-crewboard-foot',
      `${lapsText(laps)} together · ${Math.round(travel / MILE)} mi behind · `
        + `${count === 0 ? 'No shots' : count === 1 ? '1 shot' : `${count} shots`}`
        + ` · ${money(worth)}`));

    if (most) {
      panel.appendChild(element('div', 'bm-crewboard-most',
        `${most.name} has ridden most · ${nightName(most.night)}`));
    }

    // The picture at the drive-in of a night: the crew are called from the board
    // to it, and they pull out with the crowd when it is over.
    if (picture && onPicture) {
      const row = element('div', 'bm-crewboard-rides');
      const call = element('button', 'bm-crewboard-ride is-on', 'To the picture');
      call.type = 'button';
      call.setAttribute('aria-label', 'Call the crew to the picture at the drive-in');
      call.addEventListener('click', () => onPicture());
      row.appendChild(call);
      panel.appendChild(row);
    }
  };

  render();

  function close() {
    panel.remove();
    if (onClose) onClose();
  }

  return { close, primary: close };
}
