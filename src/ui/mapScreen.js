// The map of Compton: the streets, the four routes as rings, the garage, every
// rival the player has put away on their own corner, and the car itself.
//
// A route on it is a jump: the car is put down on that start line, in free
// roam, without driving across the city to get there.

import * as progress from '../game/progress.js';
import { ROUTES, IMPOUND } from '../game/city.js';

const SPAN = 480;
const GARAGE = { x: -90, z: -150 };

const hud = () => document.getElementById('hud');

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function timeString(seconds) {
  const minutes = Math.floor(seconds / 60);
  const rest = seconds - minutes * 60;
  return `${minutes}:${rest.toFixed(2).padStart(5, '0')}`;
}

export function showMap({ state, player, onJump, onClose }) {
  const panel = element('div', 'bm-map');

  // ---- the top bar -------------------------------------------------------

  const top = element('div', 'bm-map-top');
  top.appendChild(element('div', 'bm-map-title', 'COMPTON'));
  top.appendChild(element('div', 'bm-map-cash', `$${state.cash.toLocaleString('en-US')}`));

  const closeButton = element('button', 'bm-map-close');
  closeButton.type = 'button';
  closeButton.setAttribute('aria-label', 'Close the map');
  closeButton.addEventListener('click', () => close());
  top.appendChild(closeButton);

  panel.appendChild(top);

  // ---- the map -----------------------------------------------------------

  const body = element('div', 'bm-map-body');
  const frame = element('div', 'bm-map-frame');
  const canvas = document.createElement('canvas');
  canvas.className = 'bm-map-canvas';
  frame.appendChild(canvas);

  // Who has been beaten, and on which corner of the city they live.
  const rivalsAt = {};
  for (const chapter of progress.beatenRivals(state)) {
    const list = rivalsAt[chapter.race.route] ?? [];
    list.push(chapter.race.rival);
    rivalsAt[chapter.race.route] = list;
  }

  const place = (node, x, z) => {
    node.style.left = `${((x + SPAN / 2) / SPAN) * 100}%`;
    node.style.top = `${((z + SPAN / 2) / SPAN) * 100}%`;
  };

  for (const [id, route] of Object.entries(ROUTES)) {
    const start = route.points[0];
    const best = progress.bestLap(id);
    const rivals = rivalsAt[id] ?? [];

    const pin = element('button', `bm-map-pin${rivals.length ? ' has-rivals' : ''}`);
    pin.type = 'button';
    pin.setAttribute('aria-label', `Jump to ${route.name}`);
    place(pin, start[0], start[1]);
    pin.addEventListener('click', () => onJump(route));

    pin.appendChild(element('span', 'bm-map-pin-dot'));
    pin.appendChild(element('span', 'bm-map-pin-name', route.name));
    pin.appendChild(element('span', 'bm-map-pin-lap', best ? timeString(best.time) : '—'));
    if (rivals.length) {
      pin.appendChild(element('span', 'bm-map-pin-rivals', rivals.join(' · ')));
    }

    frame.appendChild(pin);
  }

  const garage = element('div', 'bm-map-garage');
  garage.setAttribute('aria-label', 'Buzz Motor Sport');
  place(garage, GARAGE.x, GARAGE.z);
  frame.appendChild(garage);

  // The police yard, where a car sits until it is paid out.
  const impound = element('div', 'bm-map-impound');
  impound.setAttribute('aria-label', 'Police impound');
  impound.appendChild(element('span', 'bm-map-impound-icon'));
  impound.appendChild(element('span', 'bm-map-pin-name', 'Impound'));
  place(impound, IMPOUND.x, IMPOUND.z);
  frame.appendChild(impound);

  body.appendChild(frame);
  panel.appendChild(body);

  // ---- the sheet of routes -----------------------------------------------

  const sheet = element('div', 'bm-map-sheet');

  for (const [id, route] of Object.entries(ROUTES)) {
    const best = progress.bestLap(id);
    const row = element('div', 'bm-map-row');

    const info = element('div', 'bm-map-row-info');
    info.appendChild(element('div', 'bm-map-row-name', route.name));
    info.appendChild(element('div', 'bm-map-row-lap', best ? `Best ${timeString(best.time)}` : 'Best —'));
    row.appendChild(info);

    const jump = element('button', 'bm-btn small', 'Jump to');
    jump.type = 'button';
    jump.setAttribute('aria-label', `Jump to ${route.name}`);
    jump.addEventListener('click', () => onJump(route));
    row.appendChild(jump);

    sheet.appendChild(row);
  }

  panel.appendChild(sheet);
  hud().appendChild(panel);

  // ---- what is drawn on it -----------------------------------------------

  const draw = () => {
    // The map is a square whatever shape the panel is, so the pins placed by
    // percentage sit exactly over the junctions they belong to.
    const size = Math.min(body.clientWidth, body.clientHeight);
    if (size <= 0) return;
    if (frame.style.width !== `${size}px`) {
      frame.style.width = `${size}px`;
      frame.style.height = `${size}px`;
    }

    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = size * ratio;
    canvas.height = size * ratio;

    const ctx = canvas.getContext('2d');
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, size, size);

    const scale = size / SPAN;
    const toX = (x) => (x + SPAN / 2) * scale;
    const toY = (z) => (z + SPAN / 2) * scale;

    // The street grid, faint under everything.
    ctx.strokeStyle = 'rgba(180, 140, 220, 0.18)';
    ctx.lineWidth = 1;
    for (let i = -3; i <= 3; i += 1) {
      ctx.beginPath();
      ctx.moveTo(toX(i * 60), 0);
      ctx.lineTo(toX(i * 60), size);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(0, toY(i * 60));
      ctx.lineTo(size, toY(i * 60));
      ctx.stroke();
    }

    // The four routes, as rings.
    ctx.strokeStyle = 'rgba(255, 138, 61, 0.9)';
    ctx.lineWidth = 2;
    for (const route of Object.values(ROUTES)) {
      ctx.beginPath();
      route.points.forEach((point, index) => {
        const x = toX(point[0]);
        const y = toY(point[1]);
        if (index === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.closePath();
      ctx.stroke();
    }

    // The car, as a gold arrow that turns with its heading.
    ctx.save();
    ctx.translate(toX(player.position.x), toY(player.position.z));
    ctx.rotate(Math.PI - player.heading);
    ctx.beginPath();
    ctx.moveTo(0, -8);
    ctx.lineTo(5.5, 6);
    ctx.lineTo(0, 3);
    ctx.lineTo(-5.5, 6);
    ctx.closePath();
    ctx.fillStyle = '#ffc23d';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
  };

  draw();

  const observer = new ResizeObserver(() => draw());
  observer.observe(frame);

  function close() {
    observer.disconnect();
    panel.remove();
  }

  return { close, primary: close };
}
