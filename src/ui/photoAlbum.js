// The album: the shots kept out of photo mode.
//
// Newest first, two to a row, with the car that was in the shot under each and
// a bin in the corner. Tapping one opens it across the screen with the car, the
// place it was taken and what the shop paid for it.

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

export function showPhotoAlbum({ onClose }) {
  const panel = element('div', 'bm-album');
  hud().appendChild(panel);

  // The shot opened across the screen, or null while the album is a grid.
  let opened = null;

  const render = () => {
    panel.replaceChildren();

    const shots = progress.albumShots();

    // ---- the top bar -----------------------------------------------------

    const top = element('div', 'bm-album-top');
    top.appendChild(element('div', 'bm-album-title', 'Album'));
    top.appendChild(element('div', 'bm-album-count',
      shots.length === 1 ? '1 shot' : `${shots.length} shots`));

    const closeButton = element('button', 'bm-album-close');
    closeButton.type = 'button';
    closeButton.setAttribute('aria-label', 'Close the album');
    closeButton.addEventListener('click', () => close());
    top.appendChild(closeButton);

    panel.appendChild(top);

    // ---- the shots -------------------------------------------------------

    const grid = element('div', 'bm-album-grid');

    if (shots.length === 0) {
      grid.appendChild(element('div', 'bm-album-empty',
        'Nothing has been shot yet. Photo mode takes them out in the city.'));
    }

    for (const shot of shots) {
      const tile = element('div', 'bm-album-tile');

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

      const caption = element('div', 'bm-album-caption');
      caption.appendChild(element('div', 'bm-album-car', shot.car));
      caption.appendChild(element('div', 'bm-album-place',
        shot.cash > 0 ? `${shot.place} · ${money(shot.cash)}` : shot.place));
      tile.appendChild(caption);

      const bin = element('button', 'bm-album-bin');
      bin.type = 'button';
      bin.setAttribute('aria-label', `Throw the shot of the ${shot.car} away`);
      bin.addEventListener('click', () => {
        progress.removeShot(shot.id);
        if (opened && opened.id === shot.id) opened = null;
        render();
      });
      tile.appendChild(bin);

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
    if (opened.cash > 0) {
      meta.appendChild(element('div', 'bm-album-full-cash', money(opened.cash)));
    }
    full.appendChild(meta);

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
    panel.remove();
    if (onClose) onClose();
  }

  return { close, primary: close };
}
