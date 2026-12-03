// The shutter for the camera in the shop: the car in the garage, shot where
// it stands.
//
// The camera itself is dragged round the car on the canvas, so the sheet and
// every readout are off the screen while it is out. This is the one control
// left on the screen: the shutter takes the shot and puts the camera, the sheet
// and the readouts back where they were.

const hud = () => document.getElementById('hud');

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

export function showShopShot({ car, onShot }) {
  const panel = element('div', 'bm-shot');

  panel.appendChild(element('div', 'bm-shot-note', 'Drag round the car'));

  const button = element('button', 'bm-shot-button');
  button.type = 'button';
  button.setAttribute('aria-label', `Shoot the ${car}`);
  button.style.backgroundImage = 'var(--icon-camera)';
  button.addEventListener('click', () => onShot());
  panel.appendChild(button);

  hud().appendChild(panel);

  return {
    close: () => panel.remove()
  };
}
