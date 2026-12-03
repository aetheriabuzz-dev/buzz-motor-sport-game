// The album: the shots kept out of photo mode.
//
// The shop judges them by the week: the shot of the week is first in gold with
// what a customer would give for it, the rest of the week's shots follow it by
// score, and the weeks before them are greyed out underneath. Each shot has the
// car it was of under it, a pin in one corner that hangs it on the wall of the
// shop, a bin in the other and what a buyer will give for it beside the car.
// The shot of the week is offered to a magazine under it, which pays more for
// it and takes it once. Tapping a shot opens it across the screen with the car,
// the place it was taken and what the shop paid for it. A shot taken with the
// crew out on the road carries a small crew mark beside the car's name, and it
// is worth a little more to a buyer and to the magazine. A shot opened across
// the screen is saved to the phone as a file of its own, named for the car and
// the place it was taken, and it says it has been saved for a moment.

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

function dayString(at) {
  const date = new Date(at);
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

/// The file a shot is saved under on the phone: the car and the place it was
/// taken, with anything that is not a letter, a digit or a space taken out of
/// the name, so a place written with a dash in it is still a file name.
function fileName(shot) {
  const name = `${shot.car} - ${shot.place}`;
  const safe = name.replace(/[^\w\s-]+/g, ' ').replace(/\s+/g, ' ').trim();
  return safe || 'Buzz2-MotorSport';
}

export function showPhotoAlbum({ state, onClose, onSell }) {
  const panel = element('div', 'bm-album');
  hud().appendChild(panel);

  // The shot opened across the screen, or null while the album is a grid.
  let opened = null;

  // The note under a shot just saved to the phone, and how long it has left to
  // say so: the file is taken down and the note reads it for a moment.
  let savedEl = null;
  let savedTimer = null;

  /// The shot across the screen is kept on the phone as well as in the album:
  /// the picture is taken down as a file named for the car and the place, and
  /// the note under it says so for a moment. The shop's own buyer and the
  /// magazine are left as they are.
  const saveShot = (shot) => {
    if (!shot || !shot.image) return;

    const link = document.createElement('a');
    link.href = shot.image;
    link.download = `${fileName(shot)}.png`;
    document.body.appendChild(link);
    link.click();
    link.remove();

    if (savedTimer) clearTimeout(savedTimer);

    if (savedEl) {
      savedEl.textContent = 'Saved to the phone';
      savedEl.classList.add('is-on');
    }

    savedTimer = setTimeout(() => {
      savedTimer = null;
      if (!savedEl) return;

      savedEl.textContent = '';
      savedEl.classList.remove('is-on');
    }, 2000);
  };

  const render = () => {
    panel.replaceChildren();

    // A note left over from a shot that has been closed goes with it.
    savedEl = null;
    if (savedTimer) {
      clearTimeout(savedTimer);
      savedTimer = null;
    }

    // The shots as the shop judges them: this week's by score, with the best of
    // them first in gold, and the weeks before them greyed out underneath.
    const judged = progress.albumJudged(state);

    // ---- the top bar -----------------------------------------------------

    const top = element('div', 'bm-album-top');
    top.appendChild(element('div', 'bm-album-title', 'Album'));
    top.appendChild(element('div', 'bm-album-count',
      `Week ${judged.week + 1} · ${judged.shots.length === 1
        ? '1 shot'
        : `${judged.shots.length} shots`}`));

    const closeButton = element('button', 'bm-album-close');
    closeButton.type = 'button';
    closeButton.setAttribute('aria-label', 'Close the album');
    closeButton.addEventListener('click', () => close());
    top.appendChild(closeButton);

    panel.appendChild(top);

    // ---- the shots -------------------------------------------------------

    const grid = element('div', 'bm-album-grid');

    if (judged.shots.length === 0) {
      grid.appendChild(element('div', 'bm-album-empty',
        'Nothing has been shot yet. Photo mode takes them out in the city.'));
    }

    for (const entry of judged.shots) {
      const shot = entry.shot;

      // The shot on the wall of the shop is the one pinned, the shot of the
      // week is put first in gold, and a week gone by is greyed out.
      const pinned = !!shot.pinned;
      const marks = `bm-album-tile${pinned ? ' is-pinned' : ''}`
        + `${entry.best ? ' is-best' : ''}${entry.old ? ' is-old' : ''}`;
      const tile = element('div', marks);

      const open = element('button', 'bm-album-shot');
      open.type = 'button';
      open.setAttribute('aria-label', `Open the shot of the ${shot.car}`);

      const image = element('img', 'bm-album-thumb');
      image.src = shot.image;
      image.alt = `The ${shot.car} at ${shot.place}`;
      open.appendChild(image);
      open.addEventListener('click', () => {
        opened = shot;
        render();
      });
      tile.appendChild(open);

      // The car and the place under the shot, with what a buyer will give for
      // it beside them: the shot goes for the money and comes out of the album.
      const foot = element('div', 'bm-album-foot');

      const caption = element('div', 'bm-album-caption');
      const name = element('div', 'bm-album-car', shot.car);

      // A shot taken with the crew out on the road is marked beside the car's
      // name, so the picture with them in it is known at a glance.
      if (shot.crew) name.appendChild(element('span', 'bm-album-crew', 'Crew'));
      caption.appendChild(name);
      caption.appendChild(element('div', 'bm-album-place',
        shot.cash > 0 ? `${shot.place} · ${money(shot.cash)}` : shot.place));

      // What the shot scores in this week, in gold on the shot of the week; a
      // shot of a week that has gone by has no score under it any more.
      if (!entry.old) {
        caption.appendChild(element('div',
          `bm-album-score${entry.best ? ' is-best' : ''}`,
          entry.best ? `Shot of the week · ${entry.score}` : `Score ${entry.score}`));
      }
      foot.appendChild(caption);

      const worth = entry.worth;
      const sell = element('button', 'bm-album-sell', money(worth));
      sell.type = 'button';
      sell.setAttribute('aria-label',
        `Sell the shot of the ${shot.car} for ${money(worth)}`);
      sell.addEventListener('click', () => {
        progress.sellShot(state, shot.id);
        if (opened && opened.id === shot.id) opened = null;
        if (onSell) onSell();
        render();
      });
      foot.appendChild(sell);

      tile.appendChild(foot);

      // The shot of the week is offered to a magazine beside the shop's own
      // buyer: it pays more for it, and it takes the shot once and then leaves
      // the shop's offer as the only one on it.
      if (entry.best && !shot.magazine) {
        const offered = progress.magazinePrice(state, shot);
        const magazine = element('button', 'bm-album-magazine',
          `Magazine · ${money(offered)}`);
        magazine.type = 'button';
        magazine.setAttribute('aria-label',
          `Sell the shot of the ${shot.car} to a magazine for ${money(offered)}`);
        magazine.addEventListener('click', () => {
          progress.sellShotToMagazine(state, shot.id);
          if (onSell) onSell();
          render();
        });
        tile.appendChild(magazine);
      }

      const bin = element('button', 'bm-album-bin');
      bin.type = 'button';
      bin.setAttribute('aria-label', `Throw the shot of the ${shot.car} away`);
      bin.addEventListener('click', () => {
        progress.removeShot(shot.id);
        if (opened && opened.id === shot.id) opened = null;
        render();
      });
      tile.appendChild(bin);

      // The pin hangs the shot on the wall of the shop in place of the newest
      // one, and the wall keeps it there until another is pinned.
      const pin = element('button', `bm-album-pin${pinned ? ' is-on' : ''}`);
      pin.type = 'button';
      pin.setAttribute('aria-label', pinned
        ? `The shot of the ${shot.car} is on the wall of the shop`
        : `Pin the shot of the ${shot.car} to the wall of the shop`);
      pin.addEventListener('click', () => {
        progress.pinShot(shot.id);
        render();
      });
      tile.appendChild(pin);

      grid.appendChild(tile);
    }

    panel.appendChild(grid);

    // ---- one shot across the screen --------------------------------------

    if (!opened) return;

    const full = element('div', 'bm-album-full');

    const picture = element('img', 'bm-album-full-image');
    picture.src = opened.image;
    picture.alt = `The ${opened.car} at ${opened.place}`;
    full.appendChild(picture);

    const meta = element('div', 'bm-album-full-meta');
    meta.appendChild(element('div', 'bm-album-full-car', opened.car));
    meta.appendChild(element('div', 'bm-album-full-place',
      `${opened.place} · ${dayString(opened.at)}`));

    // A shot taken with the crew out on the road says so under it, so the
    // picture that has them in it is known from the album as well as the wall.
    if (opened.crew) {
      meta.appendChild(element('div', 'bm-album-full-crew', 'The crew were in the shot'));
    }
    if (opened.cash > 0) {
      meta.appendChild(element('div', 'bm-album-full-cash', money(opened.cash)));
    }
    full.appendChild(meta);

    // The shot is kept on the phone as well as in the album: a save button
    // under it takes the picture down as a file of its own, and the note beside
    // the button says it has been saved for a moment.
    const saving = element('div', 'bm-album-save-row');

    const save = element('button', 'bm-album-save', 'Save to the phone');
    save.type = 'button';
    save.setAttribute('aria-label', `Save the shot of the ${opened.car} to the phone`);
    save.addEventListener('click', () => saveShot(opened));
    saving.appendChild(save);

    savedEl = element('div', 'bm-album-saved');
    saving.appendChild(savedEl);

    full.appendChild(saving);

    const back = element('button', 'bm-album-close', '');
    back.type = 'button';
    back.setAttribute('aria-label', 'Close the shot');
    back.addEventListener('click', () => {
      opened = null;
      render();
    });
    full.appendChild(back);

    panel.appendChild(full);
  };

  render();

  function close() {
    // A note left saying a shot has been saved goes with the album.
    if (savedTimer) clearTimeout(savedTimer);
    savedTimer = null;
    savedEl = null;

    panel.remove();
    if (onClose) onClose();
  }

  return { close, primary: close };
}
