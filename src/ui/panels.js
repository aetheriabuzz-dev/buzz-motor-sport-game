// The cards that sit over the city: the story beats, the garage, the pause menu
// and the results.
//
// They are DOM inside #hud, because Three has no text and no hit-testing. Each
// one returns { close, primary } so the scene can also drive it from the
// keyboard: Enter always takes the main action.

import * as progress from '../game/progress.js';
import { ROUTES } from '../game/city.js';

const hud = () => document.getElementById('hud');

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function button(label, onClick, variant = '') {
  const node = element('button', `bm-btn ${variant}`.trim(), label);
  node.type = 'button';
  node.addEventListener('click', onClick);
  return node;
}

function card(kicker, title) {
  const panel = element('div', 'bm-panel');
  const box = element('div', 'bm-card');
  if (kicker) box.appendChild(element('div', 'bm-kicker', kicker));
  if (title) box.appendChild(element('h2', 'bm-title', title));
  panel.appendChild(box);
  hud().appendChild(panel);
  return { panel, box, close: () => panel.remove() };
}

function money(value) {
  return `$${Math.round(value).toLocaleString('en-US')}`;
}

/// Miles read short of ten with a decimal, and long ones in full thousands.
function formatMiles(value) {
  return value < 10 ? value.toFixed(1) : Math.round(value).toLocaleString('en-US');
}

/// Cash that went out of the pocket reads with a minus in front of it.
function signedMoney(value) {
  return value < 0 ? `−${money(-value)}` : money(value);
}

function timeString(seconds) {
  const minutes = Math.floor(seconds / 60);
  const rest = seconds - minutes * 60;
  return `${minutes}:${rest.toFixed(2).padStart(5, '0')}`;
}

// Big Mike, on a lap worth remembering.
const MIKE_RECORDS = [
  "That's the line right there. Nobody in this city runs it faster.",
  'Well damn. I just wrote that lap on the wall of the shop.',
  'That lap had your name all over it. Run it like that every time.',
  'I told you the car had more in it. Listen to me more often.',
  'Fastest lap this city has seen. Now let them try to take it.'
];

function resultsRow(label, value) {
  const row = element('div', 'bm-results');
  row.appendChild(element('span', 'bm-label', label));
  const strong = element('strong', '', value);
  row.appendChild(strong);
  return row;
}

export function showTitleMenu({ state, onRace, onFreeRoam, onReset }) {
  const { box, close } = card('Compton · California', 'Buzz2-MotorSport');
  const chapter = progress.chapterAt(state.chapter);

  box.appendChild(element(
    'p',
    'bm-line',
    "Big Mike runs the streets of Compton in a purple coupe with gold stripes. Win the blocks, take the city, and put the shop on the map."
  ));
  box.appendChild(chapter
    ? element('div', 'bm-meta', `Next · Chapter ${state.chapter + 1} · ${chapter.title}`)
    : element('div', 'bm-meta', 'The city is yours · free roam as long as you like'));

  box.appendChild(button(chapter ? 'Continue career' : 'Free roam the city', onRace, 'primary'));
  box.appendChild(button('Free roam', onFreeRoam));

  const wipe = button('New career', () => {
    if (wipe.dataset.armed === '1') {
      close();
      onReset();
      return;
    }
    wipe.dataset.armed = '1';
    wipe.textContent = 'Tap again to wipe the save';
    wipe.classList.add('is-locked');
  });
  box.appendChild(wipe);

  const touch =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(any-pointer: coarse)').matches;
  box.appendChild(element(
    'p',
    'bm-line',
    touch
      ? 'Steer with the pads at the bottom left, gas and brake on the right, nitrous above the gas. The flag starts the next race and the wrench opens the garage. A game pad on the end of a wire works too: the left stick steers, the triggers drive it, A is the handbrake, B the bottle, X the horn, Y the lamps and Start pauses.'
      : 'W A S D or the arrow keys drive, Space is the handbrake, Shift is nitrous, Enter starts the race, G opens the garage and P pauses. A game pad on the end of a wire works too: the left stick steers, the triggers drive it, A is the handbrake, B the bottle, X the horn, Y the lamps and Start pauses.'
  ));

  return { close, primary: onRace };
}

export function showStory(chapter, { onStart }) {
  const index = progress.CHAPTERS.indexOf(chapter) + 1;
  const { box, close } = card(`Chapter ${index} · ${chapter.place}`, chapter.title);

  for (const line of chapter.story) box.appendChild(element('p', 'bm-line', line));

  const route = ROUTES[chapter.race.route];
  box.appendChild(element(
    'div',
    'bm-meta',
    `${chapter.race.rival} · ${route ? route.name : 'The city'} · ${chapter.race.laps} laps · ${money(chapter.race.reward)}`
  ));

  const start = () => {
    close();
    onStart();
  };
  box.appendChild(button("Let's ride", start, 'primary'));

  return { close, primary: start };
}

export function showResults({ won, rematch, rival, track, time, bestLap, record, reward, cash, miles = 0, hasNext, line, slipCar, onContinue, onRetry, onGarage }) {
  const kicker = `${rematch ? (won ? 'Rematch won' : 'Rematch lost') : won ? 'Race won' : 'Second place'} · ${track}`;
  const { box, close } = card(kicker, won ? 'You took the block' : `${rival} got there first`);

  box.appendChild(element('p', 'bm-line', line));

  if (slipCar) {
    box.appendChild(element('div', 'bm-section', 'Pink slip'));
    box.appendChild(element(
      'p',
      'bm-line',
      `${slipCar.name} is yours. It is in the garage, painted and tuned the way they raced it.`
    ));
  }

  if (record) {
    const quote = MIKE_RECORDS[Math.floor(Math.random() * MIKE_RECORDS.length)];
    box.appendChild(element('div', 'bm-section', 'New lap record'));
    box.appendChild(element('p', 'bm-line', `Big Mike · “${quote}”`));
  }

  box.appendChild(resultsRow('YOUR TIME', timeString(time)));
  box.appendChild(resultsRow('BEST LAP', bestLap ? timeString(bestLap) : '—'));
  if (miles > 0) box.appendChild(resultsRow('MILES', `${formatMiles(miles)} mi`));
  if (!slipCar) box.appendChild(resultsRow(rematch ? 'STAKE' : 'PAYOUT', signedMoney(reward)));
  box.appendChild(resultsRow('IN YOUR POCKET', money(cash)));

  const cont = () => {
    close();
    onContinue();
  };
  const retry = () => {
    close();
    onRetry();
  };
  const garage = () => {
    close();
    onGarage();
  };

  const primaryAction = won || rematch ? cont : retry;
  const primaryLabel = won || rematch
    ? rematch ? 'Back to the city' : hasNext ? 'Next chapter' : 'Back to the city'
    : 'Run it again';

  box.appendChild(button(primaryLabel, primaryAction, 'primary'));
  box.appendChild(button('Garage', garage));

  return { close, primary: primaryAction };
}

export function showPause({ onResume, onGarage, onRestart }) {
  const { box, close } = card('Paused', 'Take a breath');
  box.appendChild(element('p', 'bm-line', 'The blocks can wait a minute.'));

  const resume = () => {
    close();
    onResume();
  };
  const garage = () => {
    close();
    onGarage();
  };
  const restart = () => {
    close();
    onRestart();
  };

  box.appendChild(button('Back on the road', resume, 'primary'));
  box.appendChild(button('Garage', garage));
  box.appendChild(button('Restart the race', restart));

  return { close, primary: resume };
}

/// One line of the paint bay: a label and a row of swatches, each with what it
/// costs. The swatch the car already wears is ringed.
function paintRow(label, options, current, cash, onPick) {
  const row = element('div', 'bm-paint');
  row.appendChild(element('div', 'bm-paint-label', label));

  const chips = element('div', 'bm-chips');

  for (const option of options) {
    const value = option.color ?? null;
    const swatch = element('div', 'bm-swatch');

    const chip = element('button', 'bm-chip');
    chip.type = 'button';
    chip.setAttribute('aria-label', `${option.name} · ${option.price ? money(option.price) : 'free'}`);

    if (value === null) chip.classList.add('is-empty');
    else chip.style.backgroundColor = `#${value.toString(16).padStart(6, '0')}`;

    if (current === value) chip.classList.add('is-on');
    if (option.price > 0 && cash < option.price && current !== value) {
      chip.disabled = true;
      chip.classList.add('is-locked');
    }

    chip.addEventListener('click', () => onPick(option));
    swatch.appendChild(chip);

    const price = option.price === 0
      ? 'free'
      : option.price >= 1000
        ? `${Math.round(option.price / 100) / 10}k`
        : String(option.price);
    swatch.appendChild(element('span', 'bm-chip-price', price));

    chips.appendChild(swatch);
  }

  row.appendChild(chips);
  return row;
}

/// A card over the road, not a wall: the player is still driving while they
/// decide what to put on the line. The kicker, the title and the line are the
/// event's own, so the same card asks for a sprint from the lights and for a run
/// home from the drive-in.
export function showChallengePrompt({ name, stakes, cash, kicker, title, line, onPick, onDismiss }) {
  const panel = element('div', 'bm-prompt');
  const box = element('div', 'bm-card bm-prompt-card');

  box.appendChild(element('div', 'bm-kicker', kicker ?? `${name} · at the lights`));
  box.appendChild(element('h2', 'bm-title', title ?? 'Two blocks for the money'));
  box.appendChild(element('p', 'bm-line', line ?? 'Pick what goes on the line. Win it or lose it.'));

  const row = element('div', 'bm-stakes');
  const picks = stakes.map((value, index) => {
    const play = button(`${index + 1} · ${money(value)}`, () => pick(index), 'small');
    play.setAttribute('aria-label', `Wager ${money(value)}`);
    if (cash < value) {
      play.disabled = true;
      play.classList.add('is-locked');
    }
    row.appendChild(play);
    return play;
  });
  box.appendChild(row);

  const foot = element('div', 'bm-prompt-foot');
  foot.appendChild(button('Not now', () => dismiss(), 'small'));
  box.appendChild(foot);

  panel.appendChild(box);
  hud().appendChild(panel);

  function close() {
    panel.remove();
  }

  function pick(index) {
    const value = stakes[index];
    if (value === undefined || cash < value) return;
    close();
    onPick(index);
  }

  function dismiss() {
    close();
    onDismiss();
  }

  return { close, pick, dismiss, primary: () => pick(0), picks };
}

function damageLabel(damage) {
  if (damage <= 0) return 'Straight as it came out of the shop';
  if (damage < 0.25) return 'A few scuffs';
  if (damage < 0.6) return 'Dents down the door';
  if (damage < 0.9) return 'Heavy dents all over';
  return 'Wrecked panels';
}

export function showGarage({ state, onChange, onRematch, onSeriesRace, onDyno, onTestDrive, onCalendar, onProgramme, onDaybook, onLedger, onSlips, onTrophies, onRecord, onClub, onLogbook, onHall, onPractice, onFleet, onRadio, onCalls, onCrew, onDecals, onLivery, onBuilder, onCard, onSetup, onNight, onClose }) {
  // A sheet rather than a wall: the car stays in view above it, so a paint job
  // can be seen on the car as it is picked.
  const panel = element('div', 'bm-panel is-sheet');
  const box = element('div', 'bm-card is-sheet');
  panel.appendChild(box);
  hud().appendChild(panel);
  const close = () => panel.remove();

  const render = () => {
    box.replaceChildren();
    box.appendChild(element('div', 'bm-kicker', 'Garage · Buzz Motor Sport'));
    box.appendChild(element('h2', 'bm-title', 'Pick your weapon'));

    const head = element('div', 'bm-rowhead');
    head.appendChild(element('span', 'bm-label', 'CASH'));
    head.appendChild(element('span', 'bm-cash', money(state.cash)));
    box.appendChild(head);

    // The driver card: the career at a glance.
    box.appendChild(element('div', 'bm-section', 'Driver'));
    box.appendChild(button('Driver card', () => onCard()));

    // The set-up card: what the car is set up with, all on one card.
    box.appendChild(element('div', 'bm-section', 'The set-up'));
    box.appendChild(button('Set-up card', () => onSetup()));

    // The fleet: every car in the shop, and what each of them needs.
    box.appendChild(element('div', 'bm-section', 'The fleet'));
    box.appendChild(button('Fleet board', () => onFleet()));

    // The crew: the two cars that ride with the player, and what each of them
    // has come to on the road.
    box.appendChild(element('div', 'bm-section', 'The crew'));
    box.appendChild(button('Crew board', () => onCrew()));

    // The radio: the set in the car on three channels, and which of them the crew
    // have been called up on in the week.
    const nights = progress.radioNights(state);
    const used = nights.filter((night) => night !== null).length;
    box.appendChild(element('div', 'bm-section', 'The radio'));
    box.appendChild(button(used > 0
      ? `Radio board · ${used} used`
      : 'Radio board', () => onRadio()));

    // The call log: every call made on the radio, newest first, with the car that
    // answered and what was said on it.
    const calls = progress.callLog(state);
    box.appendChild(element('div', 'bm-section', 'The call log'));
    box.appendChild(button(calls.calls.length > 0
      ? `Call log · ${calls.calls.length} calls`
      : 'Call log', () => onCalls()));

    // The logbook: every thing the crew did out on the road, newest first, with
    // the night and the hour of each of them.
    const log = progress.logBook(state);
    box.appendChild(element('div', 'bm-section', 'The logbook'));
    box.appendChild(button(log.entries.length > 0
      ? `Logbook · ${log.entries.length} written`
      : 'Logbook', () => onLogbook()));

    // The lock-up at the yard: an old car under a sheet, and what it costs to
    // take blind — nothing of it is known until it has been paid for.
    const lock = progress.lockUpInfo(state);
    if (lock.open) {
      box.appendChild(element('div', 'bm-section', 'The lock-up'));

      const row = element('div', 'bm-car');
      const info = element('div', 'bm-car-info');
      info.appendChild(element('div', 'bm-car-name', 'An old car under a sheet'));
      info.appendChild(element('div', 'bm-car-tag', lock.left === 1
        ? 'At the yard · the last one · take it blind'
        : `At the yard · ${lock.left} in there · take it blind`));
      row.appendChild(info);

      const price = lock.price;
      const buy = button(money(price), () => {
        if (progress.openLockUp(state)) {
          onChange('lockup');
          render();
        }
      }, 'small');
      buy.classList.add('is-slip');
      buy.setAttribute('aria-label',
        `Take the old car in the lock-up blind for ${money(price)}`);
      if (state.cash < price) buy.disabled = true;
      row.appendChild(buy);

      box.appendChild(row);
    }

    box.appendChild(element('div', 'bm-section', 'The shop'));
    for (const car of progress.garageCars(state)) {
      const owned = !!state.cars[car.id];
      const active = state.active === car.id;
      const held = owned && progress.isImpounded(state, car.id);
      // The last car in the garage is the one thing that cannot go, and a car
      // in the yard has to be paid out before it can be sold.
      const sellable = owned && !held && Object.keys(state.cars).length > 1;
      const row = element('div', `bm-car${active ? ' is-active' : ''}${held ? ' is-held' : ''}`);

      const info = element('div', 'bm-car-info');
      info.appendChild(element('div', 'bm-car-name', car.name));

      // A car past its release date is up on the block, and the row says what
      // it is down to.
      const blocked = held && progress.onBlock(state, car.id);
      let tag = `${car.tag}${owned ? ' · in the shop' : ''}`;
      if (blocked) {
        const left = Math.max(1, progress.BLOCK_DAYS - progress.blockDays(state, car.id));
        tag = `${car.tag} · on the block · ${left === 1 ? 'gone tomorrow' : `${left} days left`}`;
      } else if (held) {
        tag = `${car.tag} · held in the yard`;
      }

      info.appendChild(element('div', 'bm-car-tag', tag));

      // The odometer, and the trip it is carrying since it was reset.
      if (owned) {
        const miles = progress.milesFor(state, car.id);
        const mileLine = element('div', 'bm-car-miles');
        mileLine.appendChild(element('span', 'bm-mile-total', `${formatMiles(miles.total)} mi`));

        const reset = element('button', 'bm-mile-reset', `Trip ${formatMiles(miles.trip)}`);
        reset.type = 'button';
        reset.setAttribute('aria-label', `Reset the trip on the ${car.name}`);
        reset.disabled = miles.trip <= 0;
        reset.addEventListener('click', () => {
          progress.resetTrip(state, car.id);
          onChange('trip');
          render();
        });
        mileLine.appendChild(reset);
        info.appendChild(mileLine);
      }
      row.appendChild(info);

      // What the trade would give for it, right on the row.
      if (sellable) {
        const value = progress.sellValue(state, car.id);
        const sell = button(`Sell ${money(value)}`, () => {
          if (progress.sellCar(state, car.id) > 0) {
            onChange('sell');
            render();
          }
        }, 'small');
        sell.classList.add('is-sell');
        sell.setAttribute('aria-label', `Sell ${car.name} for ${money(value)}`);
        row.appendChild(sell);
      }

      if (active) {
        row.appendChild(element('span', 'bm-badge', 'DRIVING'));
      } else if (blocked) {
        // Up on the block: the car comes home at what it is down to rather
        // than the release fee, and it goes to whoever pays that.
        const price = progress.auctionPrice(state, car.id);
        const buy = button(money(price), () => {
          if (progress.buyAuctionCar(state, car.id)) {
            onChange('release');
            render();
          }
        }, 'small');
        buy.setAttribute('aria-label', `Buy ${car.name} back for ${money(price)}`);
        buy.classList.add('is-slip');
        if (state.cash < price) buy.disabled = true;
        row.appendChild(buy);
      } else if (held) {
        // What it costs to get it back out of the yard.
        const fee = progress.impoundFee(state, car.id);
        const release = button(money(fee), () => {
          if (progress.releaseCar(state, car.id)) {
            onChange('release');
            render();
          }
        }, 'small');
        release.setAttribute('aria-label', `Release ${car.name} for ${money(fee)}`);
        if (state.cash < fee) release.disabled = true;
        row.appendChild(release);
      } else if (owned) {
        row.appendChild(button('Drive', () => {
          progress.selectCar(state, car.id);
          onChange('car');
          render();
        }, 'small'));
      } else {
        // A car that has not been bought can be taken out for a minute first.
        const test = button('Test', () => onTestDrive(car.id), 'small');
        test.setAttribute('aria-label', `Test drive the ${car.name}`);
        row.appendChild(test);

        const affordable = state.cash >= car.price;
        const buy = button(money(car.price), () => {
          if (progress.buyCar(state, car.id)) {
            onChange('car');
            render();
          }
        }, 'small');
        if (!affordable) buy.disabled = true;
        row.appendChild(buy);
      }

      box.appendChild(row);
    }

    const car = progress.activeCar(state);
    const levels = progress.levelsFor(state, car.id);
    box.appendChild(element('div', 'bm-section', `Parts · ${car.name}`));

    // Nothing is fitted to a car on the night the engines are sealed: a part
    // bought then waits until the next one.
    const sealed = progress.partsSealed(state);
    if (sealed) {
      box.appendChild(element('div', 'bm-car-tag',
        'Engines sealed tonight · parts wait until the next night'));
    }

    for (const upgrade of progress.UPGRADES) {
      const level = levels[upgrade.key] ?? 0;
      const row = element('div', 'bm-up');

      const info = element('div', 'bm-up-info');
      info.appendChild(element('div', 'bm-up-name', `${upgrade.name} · ${upgrade.detail}`));
      const pips = element('div', 'bm-pips');
      for (let i = 0; i < progress.MAX_LEVEL; i += 1) {
        pips.appendChild(element('span', i < level ? 'bm-pip on' : 'bm-pip'));
      }
      info.appendChild(pips);
      row.appendChild(info);

      if (level >= progress.MAX_LEVEL) {
        row.appendChild(element('span', 'bm-badge', 'MAX'));
      } else {
        const cost = progress.upgradeCost(car, upgrade.key, level);
        const buy = button(money(cost), () => {
          if (progress.buyUpgrade(state, upgrade.key)) {
            onChange('upgrade');
            render();
          }
        }, 'small');
        if (state.cash < cost || sealed) buy.disabled = true;
        row.appendChild(buy);
      }

      box.appendChild(row);
    }

    // The bay: a customer car booked in for work. A race run is a day, so the
    // job has to be fitted before its deadline runs out.
    const bays = progress.daybookJobs(state).filter((job) => job.status === 'taken');

    if (bays.length > 0) {
      box.appendChild(element('div', 'bm-section', 'Work in the bay'));

      for (const job of bays) {
        const row = element('div', 'bm-up');
        const info = element('div', 'bm-up-info');
        info.appendChild(element('div', 'bm-up-name', `${job.work} · ${job.car}`));

        const left = job.days === 1 ? 'last day' : `${job.days} days left`;
        info.appendChild(element('div', 'bm-car-tag',
          `${job.customer} · ${left} · pays ${money(job.fee)}`));
        row.appendChild(info);

        const fit = button('Fit it', () => {
          if (progress.fitDaybookJob(state, job.id) > 0) {
            onChange('daybook');
            render();
          }
        }, 'small');
        fit.setAttribute('aria-label', `Fit the ${job.work} for ${job.customer}`);
        row.appendChild(fit);

        box.appendChild(row);
      }
    }

    // The tyre pressures: the rear set soft, stock or hard, kept with the car.
    // A soft set hooks up off the line, a hard one rolls quicker down the strip.
    const pressure = progress.pressureFor(state, car.id);
    box.appendChild(element('div', 'bm-section', 'Tyre pressures'));

    for (const option of progress.TYRE_PRESSURES) {
      const row = element('div', 'bm-up');

      const info = element('div', 'bm-up-info');
      info.appendChild(element('div', 'bm-up-name', `${option.name} · ${option.detail}`));
      row.appendChild(info);

      if (pressure === option.key) {
        row.appendChild(element('span', 'bm-badge', 'SET'));
      } else {
        const set = button('Set it', () => {
          if (progress.setPressure(state, car.id, option.key)) {
            onChange('pressure');
            render();
          }
        }, 'small');
        set.setAttribute('aria-label',
          `Set the rear tyres ${option.name.toLowerCase()} on the ${car.name}`);
        row.appendChild(set);
      }

      box.appendChild(row);
    }

    // The strip-out: weight taken out of a car a little at a time, so a lighter
    // car is quicker off the line and puts less of its drive down for it.
    const trim = progress.trimFor(state, car.id);
    const weight = progress.carWeight(state, car.id);
    box.appendChild(element('div', 'bm-section', 'Strip-out'));

    const trimRow = element('div', 'bm-up');
    const trimInfo = element('div', 'bm-up-info');
    trimInfo.appendChild(element('div', 'bm-up-name',
      `${weight.toLocaleString('en-US')} kg on the scales`));
    const trimPips = element('div', 'bm-pips');
    for (let i = 0; i < progress.TRIM_MAX; i += 1) {
      trimPips.appendChild(element('span', i < trim ? 'bm-pip on' : 'bm-pip'));
    }
    trimInfo.appendChild(trimPips);
    trimRow.appendChild(trimInfo);

    if (trim >= progress.TRIM_MAX) {
      trimRow.appendChild(element('span', 'bm-badge', 'STRIPPED'));
    } else {
      const cost = progress.trimCost(state, car.id);
      const strip = button(money(cost), () => {
        if (progress.stripOut(state, car.id)) {
          onChange('trim');
          render();
        }
      }, 'small');
      strip.setAttribute('aria-label',
        `Strip ${progress.TRIM_STEP} kg out of the ${car.name} for ${money(cost)}`);
      if (state.cash < cost) strip.disabled = true;
      trimRow.appendChild(strip);
    }

    box.appendChild(trimRow);

    // The ballast box: weight bolted back into the car a step at a time, so a
    // heavier car puts its drive down better off the line and comes away slower.
    const ballast = progress.ballastFor(state, car.id);
    box.appendChild(element('div', 'bm-section', 'Ballast'));

    const ballastRow = element('div', 'bm-up');
    const ballastInfo = element('div', 'bm-up-info');
    ballastInfo.appendChild(element('div', 'bm-up-name',
      `${progress.carWeight(state, car.id).toLocaleString('en-US')} kg on the scales`));
    const ballastPips = element('div', 'bm-pips');
    for (let i = 0; i < progress.BALLAST_MAX; i += 1) {
      ballastPips.appendChild(element('span', i < ballast ? 'bm-pip on' : 'bm-pip'));
    }
    ballastInfo.appendChild(ballastPips);
    ballastRow.appendChild(ballastInfo);

    if (ballast >= progress.BALLAST_MAX) {
      ballastRow.appendChild(element('span', 'bm-badge', 'BALLASTED'));
    } else {
      const cost = progress.ballastCost(state, car.id);
      const bolt = button(money(cost), () => {
        if (progress.addBallast(state, car.id)) {
          onChange('trim');
          render();
        }
      }, 'small');
      bolt.setAttribute('aria-label',
        `Bolt ${progress.BALLAST_STEP} kg back into the ${car.name} for ${money(cost)}`);
      if (state.cash < cost) bolt.disabled = true;
      ballastRow.appendChild(bolt);
    }

    box.appendChild(ballastRow);

    // The corner weights: the car set square on its pads a step at a time, so it
    // leaves the line straight instead of pulling to one side.
    const corners = progress.cornersFor(state, car.id);
    box.appendChild(element('div', 'bm-section', 'Corner weights'));

    const cornerRow = element('div', 'bm-up');
    const cornerInfo = element('div', 'bm-up-info');
    const cornerWeights = progress.cornerWeights(state, car.id);
    cornerInfo.appendChild(element('div', 'bm-up-name', cornerWeights.off > 0
      ? `${cornerWeights.off} kg out of square`
      : 'Square on its pads'));
    const cornerPips = element('div', 'bm-pips');
    for (let i = 0; i < progress.CORNER_MAX; i += 1) {
      cornerPips.appendChild(element('span', i < corners ? 'bm-pip on' : 'bm-pip'));
    }
    cornerInfo.appendChild(cornerPips);
    cornerRow.appendChild(cornerInfo);

    if (corners >= progress.CORNER_MAX) {
      cornerRow.appendChild(element('span', 'bm-badge', 'SQUARE'));
    } else {
      const cost = progress.cornerCost(state, car.id);
      const square = button(money(cost), () => {
        if (progress.setCorners(state, car.id)) {
          onChange('corners');
          render();
        }
      }, 'small');
      square.setAttribute('aria-label',
        `Set the ${car.name} square on its pads for ${money(cost)}`);
      if (state.cash < cost) square.disabled = true;
      cornerRow.appendChild(square);
    }

    box.appendChild(cornerRow);

    // The engine bay: any motor out of another car in the garage can be
    // dropped into the one being driven.
    const motors = [car.id, ...Object.keys(state.cars).filter((id) => id !== car.id)];

    if (motors.length > 1) {
      box.appendChild(element('div', 'bm-section', `Engine bay · ${car.name}`));
      const fitted = progress.engineFor(state, car.id) ?? car.id;

      for (const motorId of motors) {
        const motor = progress.getCar(motorId);
        const power = Math.round(progress.carStats(state, motorId).topSpeed * 3.6);

        const row = element('div', 'bm-up');
        const info = element('div', 'bm-up-info');
        info.appendChild(element('div', 'bm-up-name',
          `${motorId === car.id ? 'Its own motor' : motor.name} · ${power} km/h`));
        if (motorId !== car.id) {
          info.appendChild(element('div', 'bm-dyno-gain', 'out of the garage'));
        }
        row.appendChild(info);

        if (fitted === motorId) {
          row.appendChild(element('span', 'bm-badge', 'IN IT'));
        } else {
          const cost = progress.swapCost(state, car.id, motorId);
          const fit = button(money(cost), () => {
            if (progress.swapEngine(state, car.id, motorId)) {
              onChange('engine');
              render();
            }
          }, 'small');
          fit.setAttribute('aria-label', `Fit the ${motorId === car.id ? 'own motor' : motor.name} for ${money(cost)}`);
          if (state.cash < cost || sealed) fit.disabled = true;
          row.appendChild(fit);
        }

        box.appendChild(row);
      }
    }

    // What the dents are costing, and what it takes to be straight again.
    const damage = progress.damageFor(state, car.id);
    box.appendChild(element('div', 'bm-section', 'Bodywork'));

    const bodywork = element('div', 'bm-up');
    const bodyworkInfo = element('div', 'bm-up-info');
    bodyworkInfo.appendChild(element('div', 'bm-up-name', damageLabel(damage)));

    const bodyPips = element('div', 'bm-pips');
    for (let i = 0; i < 5; i += 1) {
      bodyPips.appendChild(element('span', i < Math.round(damage * 5) ? 'bm-pip hurt' : 'bm-pip'));
    }
    bodyworkInfo.appendChild(bodyPips);
    bodywork.appendChild(bodyworkInfo);

    if (damage <= 0) {
      bodywork.appendChild(element('span', 'bm-badge', 'CLEAN'));
    } else {
      const cost = progress.repairCost(state, car.id);
      const fix = button(money(cost), () => {
        if (progress.repairCar(state, car.id)) {
          onChange('repair');
          render();
        }
      }, 'small');
      if (state.cash < cost) fix.disabled = true;
      bodywork.appendChild(fix);
    }

    box.appendChild(bodywork);

    // The dyno: what the parts have done to the car, written as a curve.
    box.appendChild(element('div', 'bm-section', 'Dyno'));
    box.appendChild(button('Run it on the dyno', () => onDyno()));

    // The week's races, a night at a time.
    box.appendChild(element('div', 'bm-section', 'This week'));
    box.appendChild(button("This week's races", () => onCalendar()));

    // What is on in the city this night: the picture, the cruise, the market, the
    // diner and the strip, with a way to be taken to any of them.
    box.appendChild(element('div', 'bm-section', 'Tonight'));
    box.appendChild(button('Tonight in Compton', () => onNight()));

    // The race builder: the route, the laps and the field, picked here.
    box.appendChild(element('div', 'bm-section', 'Race builder'));
    box.appendChild(button('Build a race', () => onBuilder()));

    // The daybook: the cars brought in off the street needing work.
    const booked = progress.daybookJobs(state).filter((job) => job.status === 'taken').length;
    box.appendChild(element('div', 'bm-section', 'Daybook'));
    box.appendChild(button(booked > 0
      ? `Customer jobs · ${booked} in the bay`
      : 'Customer jobs', () => onDaybook()));

    // The ledger: what the week's racing and shop work came to.
    const week = progress.ledgerLines(state);
    box.appendChild(element('div', 'bm-section', 'Ledger'));
    box.appendChild(button(week.total >= 0
      ? `The week so far · up ${money(week.total)}`
      : `The week so far · down ${money(-week.total)}`, () => onLedger()));

    // The tower's time slips: every run down the strip, written down.
    const slips = progress.timeSlips(state);
    box.appendChild(element('div', 'bm-section', 'Time slips'));
    box.appendChild(button(slips.length > 0
      ? `Time slips · ${slips.length} kept`
      : 'Time slips', () => onSlips()));

    // The trophy case: what the night ladder came to.
    const trophies = progress.trophyCase(state);
    const rungs = trophies.rungs.filter((rung) => rung.taken).length;
    box.appendChild(element('div', 'bm-section', 'Trophies'));
    box.appendChild(button(trophies.champion.beaten
      ? 'Trophy case · the champion beaten'
      : rungs === trophies.rungs.length
        ? 'Trophy case · the ladder cleared'
        : `Trophy case · ${rungs} of ${trophies.rungs.length}`,
      () => onTrophies()));

    // The grudge record book: every rung of the ladder taken off the line.
    const record = progress.grudgeBook(state);
    box.appendChild(element('div', 'bm-section', 'The grudge ladder'));
    box.appendChild(button(record.cleared > 0
      ? 'Record book · the ladder cleared'
      : record.entries.length > 0
        ? `Record book · ${record.entries.length} taken`
        : 'Record book', () => onRecord()));

    // The car club: the strip's regulars and the nights out with them.
    const club = progress.carClub(state);
    box.appendChild(element('div', 'bm-section', 'The car club'));
    box.appendChild(button(club.cruises > 0
      ? `The regulars · ${club.cruises === 1 ? '1 cruise' : `${club.cruises} cruises`}`
      : 'The regulars', () => onClub()));

    // The hall of fame: the strip's records, kept beside the trophy board.
    box.appendChild(button('Hall of fame', () => onHall()));

    // The practice tree: a launch practised off a little tree between races.
    box.appendChild(element('div', 'bm-section', 'Practice tree'));
    box.appendChild(button('The practice tree', () => onPractice()));

    // The race day programme: every car that could come to the line tonight,
    // with what it comes to on the scales and the class it runs in.
    box.appendChild(element('div', 'bm-section', 'Race day'));
    box.appendChild(button('The programme', () => onProgramme()));

    const paint = progress.paintFor(state, car.id);
    box.appendChild(element('div', 'bm-section', `Paint bay · ${car.name}`));

    box.appendChild(paintRow('Body', progress.PAINT_COLORS, paint.color, state.cash, (option) => {
      if (progress.setPaint(state, 'color', option.color, option.price)) {
        onChange('paint');
        render();
      }
    }));

    box.appendChild(paintRow('Stripe & rims', progress.ACCENT_COLORS, paint.accent, state.cash, (option) => {
      if (progress.setPaint(state, 'accent', option.color, option.price)) {
        onChange('paint');
        render();
      }
    }));

    box.appendChild(paintRow('Underglow', progress.GLOWS, paint.glow, state.cash, (option) => {
      if (progress.setPaint(state, 'glow', option.color ?? null, option.price)) {
        onChange('paint');
        render();
      }
    }));

    // The paint job of the car in the bay, put on another car in the shop: the
    // body colour, the livery, the decals and the sponsor, for one price.
    const copies = progress.copyCars(state).filter((other) => other.id !== car.id);

    if (copies.length > 0) {
      box.appendChild(element('div', 'bm-section', 'Copy a paint job'));

      for (const other of copies) {
        const row = element('div', 'bm-up');
        const info = element('div', 'bm-up-info');
        info.appendChild(element('div', 'bm-up-name', other.name));
        info.appendChild(element('div', 'bm-car-tag',
          'Body, livery, plate and sponsor'));
        row.appendChild(info);

        const price = progress.copyPrice(state, other.id);
        const copy = button(money(price), () => {
          if (progress.copyPaint(state, other.id)) {
            onChange('copy');
            render();
          }
        }, 'small');
        copy.setAttribute('aria-label',
          `Put the paint job on the ${other.name} for ${money(price)}`);
        if (state.cash < price) copy.disabled = true;
        row.appendChild(copy);

        box.appendChild(row);
      }
    }

    // The body kit: a part is bought once and stays on the car it was fitted
    // to, and it shows on the car in the middle of the garage as it goes on.
    const kit = progress.kitFor(state, car.id);
    box.appendChild(element('div', 'bm-section', 'Body kit'));

    for (const part of progress.KITS) {
      const row = element('div', 'bm-up');

      const info = element('div', 'bm-up-info');
      info.appendChild(element('div', 'bm-up-name', `${part.name} · ${part.detail}`));
      if (kit[part.key]) info.appendChild(element('div', 'bm-dyno-gain is-up', 'On the car'));
      row.appendChild(info);

      if (kit[part.key]) {
        row.appendChild(element('span', 'bm-badge', 'FITTED'));
      } else {
        const buy = button(money(part.price), () => {
          if (progress.buyKit(state, part.key)) {
            onChange('kit');
            render();
          }
        }, 'small');
        buy.setAttribute('aria-label', `Fit the ${part.name} for ${money(part.price)}`);
        if (state.cash < part.price || sealed) buy.disabled = true;
        row.appendChild(buy);
      }

      box.appendChild(row);
    }

    // The decal bay: the plate on the back of the car and the line across the
    // bottom of its windscreen.
    const decals = progress.decalsFor(state, car.id);
    box.appendChild(element('div', 'bm-section', 'Decals'));

    const decalRow = element('div', 'bm-up');
    const decalInfo = element('div', 'bm-up-info');
    decalInfo.appendChild(element('div', 'bm-up-name', decals.plate || 'A blank plate'));
    decalInfo.appendChild(element('div', 'bm-car-tag', decals.line || 'A blank windscreen'));
    decalRow.appendChild(decalInfo);

    const decalBay = button('Decal bay', () => onDecals(), 'small');
    decalBay.setAttribute('aria-label', `Open the decal bay for ${car.name}`);
    decalRow.appendChild(decalBay);
    box.appendChild(decalRow);

    // The livery: the second colour across the body, the stripe down the doors
    // and the racing number on them, picked on a car in profile in the editor.
    const livery = progress.liveryFor(state, car.id);
    const split = progress.LIVERY_SPLITS.find((entry) => entry.key === livery.split);
    const stripe = progress.LIVERY_STRIPES.find((entry) => entry.key === livery.stripe);
    const worn = [split ? split.name : 'Stock'];
    if (stripe && stripe.key !== 'none') worn.push(stripe.name);
    if (livery.number) worn.push(`no. ${livery.number}`);

    box.appendChild(element('div', 'bm-section', 'Livery'));

    const liveryRow = element('div', 'bm-up');
    const liveryInfo = element('div', 'bm-up-info');
    liveryInfo.appendChild(element('div', 'bm-up-name', worn.join(' · ')));
    liveryInfo.appendChild(element('div', 'bm-car-tag', 'A split, a stripe and a number'));
    liveryRow.appendChild(liveryInfo);

    const liveryButton = button('Livery editor', () => {
      if (onLivery) onLivery();
    }, 'small');
    liveryButton.setAttribute('aria-label', `Open the livery editor for ${car.name}`);
    liveryRow.appendChild(liveryButton);
    box.appendChild(liveryRow);

    // The lap every run on a route has to beat, and the ghost that shows it.
    box.appendChild(element('div', 'bm-section', 'Best laps'));
    for (const [id, route] of Object.entries(ROUTES)) {
      const best = progress.bestLap(id);
      box.appendChild(resultsRow(route.name, best ? timeString(best.time) : '—'));
    }

    // Everyone who has been beaten, and what a rematch is worth putting on
    // the line against them.
    box.appendChild(element('div', 'bm-section', 'Rival board'));
    const beaten = progress.beatenRivals(state);

    if (beaten.length === 0) {
      box.appendChild(element('p', 'bm-line', 'Nobody on the board yet. Win a chapter and they come back for a rematch.'));
    } else {
      for (const chapter of beaten) {
        const row = element('div', 'bm-rival');
        const onOffer = progress.pinkSlipOnOffer(state, chapter);
        const slipCar = onOffer ? progress.slipCar(progress.pinkSlipId(chapter)) : null;

        const head = element('div', 'bm-rival-head');
        head.appendChild(element('div', 'bm-car-name', chapter.race.rival));
        head.appendChild(element('div', 'bm-car-tag', chapter.title));
        row.appendChild(head);

        // What their car is worth taking: the numbers it was raced with.
        if (slipCar) {
          row.appendChild(element(
            'div',
            'bm-car-tag',
            `Pink slip · ${Math.round(slipCar.stats.topSpeed * 3.6)} km/h · ${slipCar.stats.accel} pull · ${slipCar.stats.grip} grip`
          ));
        }

        const stakes = element('div', 'bm-stakes');
        const offers = progress.stakesFor(chapter);

        for (let index = 0; index < offers.length; index += 1) {
          const stake = offers[index];
          const slip = !!slipCar && index === offers.length - 1;
          const play = button(slip ? 'Pink slip' : money(stake.value), () => onRematch(chapter, stake.value, slip), 'small');

          play.setAttribute('aria-label', slip
            ? `Race for ${slipCar.name}`
            : `Rematch ${chapter.race.rival} for ${money(stake.value)}`);
          if (slip) play.classList.add('is-slip');

          if (state.cash < stake.value) {
            play.disabled = true;
            play.classList.add('is-locked');
          }
          stakes.appendChild(play);
        }
        row.appendChild(stakes);

        box.appendChild(row);
      }
    }

    // The strip championship: five rounds, points on every door, and a purse
    // for whoever is on top at the end of it.
    box.appendChild(element('div', 'bm-section', 'Strip championship'));
    const series = state.series ?? {};
    const roundCount = progress.SERIES_ROUNDS.length;

    if (series.active) {
      const nextRound = progress.SERIES_ROUNDS[series.round];
      const route = nextRound ? ROUTES[nextRound.route] : null;
      box.appendChild(element(
        'p',
        'bm-line',
        `Round ${series.round + 1} of ${roundCount}${route ? ` · ${route.name}` : ''}.`
      ));
      box.appendChild(button('Race the round', () => onSeriesRace(), 'primary'));
    } else if (series.finished) {
      box.appendChild(element(
        'p',
        'bm-line',
        series.won
          ? 'You took the strip. The purse is in the bank.'
          : 'The strip went to somebody else. It can be run again.'
      ));
      box.appendChild(button('Enter the series again', () => {
        progress.enterSeries(state);
        onChange('series');
        render();
      }));
    } else {
      box.appendChild(element(
        'p',
        'bm-line',
        `Five rounds over every route in the city, with a ${money(progress.SERIES_PURSE)} purse for the winner.`
      ));
      box.appendChild(button('Enter the strip series', () => {
        progress.enterSeries(state);
        onChange('series');
        render();
      }));
    }

    if (state.series) {
      const standings = progress.seriesStandings(state);
      standings.forEach((entry, index) => {
        const row = element('div', `bm-standings${entry.isPlayer ? ' is-player' : ''}`);
        row.appendChild(element('span', 'bm-standings-place', `${index + 1}`));
        row.appendChild(element('span', 'bm-standings-name', entry.name));
        row.appendChild(element('span', 'bm-standings-points', `${entry.points} pts`));
        box.appendChild(row);
      });
    }

    box.appendChild(button('Back to the block', onClose, 'primary'));
  };

  render();
  return { close, primary: onClose, refresh: render };
}

/// The card after a championship round: the place, the points, and the purse
/// when the last round has just been run.
export function showSeriesResults({
  roundIndex, rounds, track, place, points, time, bestLap, purse, finished, won, standings,
  onContinue, onGarage
}) {
  const { box, close } = card(
    `Round ${roundIndex} of ${rounds} · ${track}`,
    place === 1 ? 'You took the round' : `P${place} on the night`
  );

  if (finished) {
    box.appendChild(element('p', 'bm-line', won
      ? 'Big Mike tops the strip championship. The purse is in the trunk before the engine cools.'
      : 'The championship went to somebody else. The strip will be back next month.'));
  }

  box.appendChild(resultsRow('PLACE', `P${place}`));
  box.appendChild(resultsRow('POINTS', `+${points}`));
  box.appendChild(resultsRow('YOUR TIME', timeString(time)));
  box.appendChild(resultsRow('BEST LAP', bestLap ? timeString(bestLap) : '—'));
  if (purse > 0) {
    box.appendChild(resultsRow('PURSE', money(purse)));
  }

  if (finished && standings) {
    box.appendChild(element('div', 'bm-section', 'Final standings'));
    standings.forEach((entry, index) => {
      const row = element('div', `bm-standings${entry.isPlayer ? ' is-player' : ''}`);
      row.appendChild(element('span', 'bm-standings-place', `${index + 1}`));
      row.appendChild(element('span', 'bm-standings-name', entry.name));
      row.appendChild(element('span', 'bm-standings-points', `${entry.points} pts`));
      box.appendChild(row);
    });
  }

  const cont = () => {
    close();
    onContinue();
  };
  const garage = () => {
    close();
    onGarage();
  };

  box.appendChild(button(finished ? 'Back to the city' : 'Next round', cont, 'primary'));
  box.appendChild(button('Garage', garage));

  return { close, primary: cont };
}

export function showFinale({ wins, cash, onClose }) {
  const { box, close } = card('End of the road', 'King of the City');
  box.appendChild(element(
    'p',
    'bm-line',
    'Kadeem stepped out at the finish and put both hands on the roof of the coupe. The whole city watched him do it.'
  ));
  box.appendChild(element(
    'p',
    'bm-line',
    'The shop door opens at sunrise, and the name over it reads Big Mike. The blocks still run every night, and the fast car is still yours.'
  ));
  box.appendChild(resultsRow('RACES WON', String(wins)));
  box.appendChild(resultsRow('CASH', money(cash)));

  const done = () => {
    close();
    onClose();
  };
  box.appendChild(button('Free roam the city', done, 'primary'));

  return { close, primary: done };
}
