// Photo mode: the shutter, one control under it and the way out.
//
// The shutter in the middle takes the shot and the smaller button beside it takes
// the street from where the camera stands rather than the car. The cross at the
// top of the screen puts the camera and the readouts back, and the line above
// them says what the drag does.

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

export function showPhotoControls({ onShot, onWide, onExit }) {
  const panel = element('div', 'bm-photo');

  const status = element('div', 'bm-photo-status', 'Drag to move the camera');

  const shot = element('button', 'bm-photo-button');
  shot.type = 'button';
  shot.setAttribute('aria-label', 'Take the shot');
  shot.style.backgroundImage = 'var(--icon-camera)';
  shot.addEventListener('click', () => onShot());

  // Beside the shutter: the street from where the camera stands, rather than
  // the car it is stood beside.
  const wide = element('button', 'bm-photo-wide');
  wide.type = 'button';
  wide.setAttribute('aria-label', 'Take a wide shot of the street');
  wide.style.backgroundImage = 'var(--icon-scan)';
  wide.addEventListener('click', () => onWide());

  const exit = element('button', 'bm-photo-exit');
  exit.type = 'button';
  exit.setAttribute('aria-label', 'Leave photo mode');
  exit.style.backgroundImage = 'var(--icon-x)';
  exit.addEventListener('click', () => onExit());

  panel.appendChild(status);
  panel.appendChild(shot);
  panel.appendChild(wide);
  panel.appendChild(exit);

  document.getElementById('hud').appendChild(panel);

  return {
    close: () => panel.remove(),
    saved: () => {
      status.textContent = 'Shot saved';
    }
  };
}
