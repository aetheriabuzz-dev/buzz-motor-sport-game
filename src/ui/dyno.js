// The dyno in the garage.
//
// A pull to the redline, and what the parts have added to the car written as
// two curves: gold for the car as it came out of the shop, orange for the same
// car now. The three numbers beside it say what the parts have put on, and the
// row under the graph is everything that has been bolted on.

import * as progress from '../game/progress.js';

const hud = () => document.getElementById('hud');

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

/// Power at a given point on the rev range: it climbs to a peak and falls
/// away towards the redline.
function powerOf(stats, revs) {
  const peak = 0.72;
  const x = Math.min(1, Math.max(0, revs));

  const shape = x <= peak
    ? Math.pow(x / peak, 0.75)
    : 1 - Math.pow((x - peak) / (1 - peak), 1.8) * 0.38;

  return (stats.accel * 0.75 + stats.topSpeed * 0.25) * shape;
}

export function showDyno({ state, onClose }) {
  const car = progress.activeCar(state);
  const levels = progress.levelsFor(state, car.id);
  const base = car.stats;
  const tuned = progress.carStats(state, car.id);

  const panel = element('div', 'bm-dyno');

  // ---- the top bar -------------------------------------------------------

  const top = element('div', 'bm-dyno-top');
  top.appendChild(element('div', 'bm-dyno-title', car.name));
  top.appendChild(element('div', 'bm-dyno-cash', `$${state.cash.toLocaleString('en-US')}`));

  const closeButton = element('button', 'bm-dyno-close');
  closeButton.type = 'button';
  closeButton.setAttribute('aria-label', 'Close the dyno');
  closeButton.addEventListener('click', () => close());
  top.appendChild(closeButton);

  panel.appendChild(top);

  // ---- the graph and the numbers -----------------------------------------

  const body = element('div', 'bm-dyno-body');

  const graph = element('div', 'bm-dyno-graph');
  const stockCanvas = document.createElement('canvas');
  stockCanvas.className = 'bm-dyno-canvas';
  const tunedCanvas = document.createElement('canvas');
  tunedCanvas.className = 'bm-dyno-canvas bm-dyno-curve';
  graph.appendChild(stockCanvas);
  graph.appendChild(tunedCanvas);
  body.appendChild(graph);

  const numbers = element('div', 'bm-dyno-numbers');
  const rows = [
    ...,
  ];
  ...
  body.appendChild(numbers);

  panel.appendChild(body);
  ...
}
```

Let me write the whole file properly in the tool call. Let me be careful about the order of building vs appending (the observer needs the element attached).

Let me write it now.

For the rows:
```js
  const rows = [
    { label: 'Top speed', value: `${Math.round(tuned.topSpeed * 3.6)} km/h`, gain: Math.round((tuned.topSpeed - base.topSpeed) * 3.6) },
    { label: 'Pull', value: tuned.accel.toFixed(1), gain: tuned.accel - base.accel },
    { label: 'Grip', value: tuned.grip.toFixed(1), gain: tuned.grip - base.grip }
  ];

  for (const row of rows) {
    const block = element('div', 'bm-dyno-number');
    block.appendChild(element('div', 'bm-dyno-label', row.label));
    block.appendChild(element('div', 'bm-dyno-value', row.value));

    const gain = Math.round(row.gain * 10) / 10;
    const gainEl = element('div', `bm-dyno-gain${gain > 0 ? ' is-up' : gain < 0 ? ' is-down' : ''}`);
    gainEl.textContent = gain > 0 ? `+${gain}` : gain < 0 ? `−${Math.abs(gain)}` : '—';
    block.appendChild(gainEl);

    numbers.appendChild(block);
  }
```
✓ (using '−' minus sign).

Now the whole file. Let me write it.</think>

<｜DSML｜ calls>
<｜DSML｜ invoke name="create_file">
<｜DSML｜ parameter name="content" string="true">// The dyno in the garage.
//
// A pull to the redline, and what the parts have added to the car written as
// two curves: gold for the car as it came out of the shop, orange for the same
// car now. Three numbers beside the graph say what the parts have put on, and
// the row under it is everything that has been bolted to the car.

import * as progress from '../game/progress.js';

const hud = () => document.getElementById('hud');

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

/// Power at a point on the rev range: it climbs to a peak and falls away
/// towards the redline.
function powerOf(stats, revs) {
  const peak = 0.72;
  const x = Math.min(1, Math.max(0, revs));

  const shape = x <= peak
    ? Math.pow(x / peak, 0.75)
    : 1 - Math.pow((x - peak) / (1 - peak), 1.8) * 0.38;

  return (stats.accel * 0.75 + stats.topSpeed * 0.25) * shape;
}

export function showDyno({ state, onClose }) {
  const car = progress.activeCar(state);
  const levels = progress.levelsFor(state, car.id);
  const base = car.stats;
  const tuned = progress.carStats(state, car.id);

  const panel = element('div', 'bm-dyno');

  // ---- the top bar -------------------------------------------------------

  const top = element('div', 'bm-dyno-top');
  top.appendChild(element('div', 'bm-dyno-title', car.name));
  top.appendChild(element('div', 'bm-dyno-cash', `$${state.cash.toLocaleString('en-US')}`));

  const closeButton = element('button', 'bm-dyno-close');
  closeButton.type = 'button';
  closeButton.setAttribute('aria-label', 'Close the dyno');
  closeButton.addEventListener('click', () => close());
  top.appendChild(closeButton);

  panel.appendChild(top);

  // ---- the graph ---------------------------------------------------------

  const body = element('div', 'bm-dyno-body');

  const graph = element('div', 'bm-dyno-graph');
  const stockCanvas = document.createElement('canvas');
  stockCanvas.className = 'bm-dyno-canvas';
  const tunedCanvas = document.createElement('canvas');
  tunedCanvas.className = 'bm-dyno-canvas bm-dyno-curve';
  graph.appendChild(stockCanvas);
  graph.appendChild(tunedCanvas);
  body.appendChild(graph);

  // ---- the three numbers --------------------------------------------------

  const numbers = element('div', 'bm-dyno-numbers');
  const rows = [
    {
      label: 'Top speed',
      value: `${Math.round(tuned.topSpeed * 3.6)} km/h`,
      gain: Math.round((tuned.topSpeed - base.topSpeed) * 3.6)
    },
    { label: 'Pull', value: tuned.accel.toFixed(1), gain: tuned.accel - base.accel },
    { label: 'Grip', value: tuned.grip.toFixed(1), gain: tuned.grip - base.grip }
  ];

  for (const row of rows) {
    const block = element('div', 'bm-dyno-number');
    block.appendChild(element('div', 'bm-dyno-label', row.label));
    block.appendChild(element('div', 'bm-dyno-value', row.value));

    const gain = Math.round(row.gain * 10) / 10;
    const gainEl = element('div', `bm-dyno-gain${gain > 0 ? ' is-up' : gain < 0 ? ' is-down' : ''}`);
    gainEl.textContent = gain > 0 ? `+${gain}` : gain < 0 ? `−${Math.abs(gain)}` : '—';
    block.appendChild(gainEl);

    numbers.appendChild(block);
  }

  body.appendChild(numbers);
  panel.appendChild(body);

  // ---- what is bolted on --------------------------------------------------

  const parts = element('div', 'bm-dyno-parts');
  const fitted = progress.UPGRADES.filter((upgrade) => (levels[upgrade.key] ?? 0) > 0);

  if (fitted.length === 0) {
    parts.appendChild(element('div', 'bm-dyno-label', 'Straight out of the shop — nothing bolted on'));
  } else {
    for (const upgrade of fitted) {
      const chip = element('div', 'bm-dyno-part');
      chip.appendChild(element('span', 'bm-dyno-part-name', upgrade.name));

      const pips = element('div', 'bm-pips');
      const level = levels[upgrade.key] ?? 0;
      for (let i = 0; i < progress.MAX_LEVEL; i += 1) {
        pips.appendChild(element('span', i < level ? 'bm-pip on' : 'bm-pip'));
      }

      chip.appendChild(pips);
      parts.appendChild(chip);
    }
  }

  panel.appendChild(parts);

  // ---- the run ------------------------------------------------------------

  const run = element('button', 'bm-btn primary', 'Run it');
  run.type = 'button';
  run.addEventListener('click', () => sweep());
  panel.appendChild(run);

  hud().appendChild(panel);

  // ---- what is drawn on it ------------------------------------------------

  const draw = () => {
    const width = graph.clientWidth;
    const height = graph.clientHeight;
    if (width <= 0 || height <= 0) return;

    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    for (const canvas of [stockCanvas, tunedCanvas]) {
      canvas.width = width * ratio;
      canvas.height = height * ratio;
    }

    const padding = { left: 34, right: 12, top: 12, bottom: 22 };
    const plotWidth = width - padding.left - padding.right;
    const plotHeight = height - padding.top - padding.bottom;
    const ceiling = Math.max(powerOf(base, 0.72), powerOf(tuned, 0.72), 1) * 1.12;

    const toX = (revs) => padding.left + revs * plotWidth;
    const toY = (power) => padding.top + plotHeight - (power / ceiling) * plotHeight;

    const stock = stockCanvas.getContext('2d');
    stock.setTransform(ratio, 0, 0, ratio, 0, 0);
    stock.clearRect(0, 0, width, height);

    // The grid, with revs along the bottom and power up the side.
    stock.strokeStyle = 'rgba(180, 140, 220, 0.18)';
    stock.lineWidth = 1;
    for (let i = 0; i <= 4; i += 1) {
      const y = padding.top + (plotHeight / 4) * i;
      stock.beginPath();
      stock.moveTo(padding.left, y);
      stock.lineTo(padding.left + plotWidth, y);
      stock.stroke();

      const x = padding.left + (plotWidth / 4) * i;
      stock.beginPath();
      stock.moveTo(x, padding.top);
      stock.lineTo(x, padding.top + plotHeight);
      stock.stroke();
    }

    stock.fillStyle = 'rgba(255, 212, 121, 0.7)';
    stock.font = '9px -apple-system, system-ui, sans-serif';
    stock.textAlign = 'left';
    stock.fillText('IDLE', padding.left, height - 6);
    stock.textAlign = 'right';
    stock.fillText('REDLINE', padding.left + plotWidth, height - 6);

    stock.save();
    stock.translate(12, padding.top + plotHeight / 2);
    stock.rotate(-Math.PI / 2);
    stock.textAlign = 'center';
    stock.fillText('POWER', 0, 0);
    stock.restore();

    // The car as it came out of the shop.
    stock.strokeStyle = '#ffc23d';
    stock.lineWidth = 2.5;
    stock.beginPath();
    for (let i = 0; i <= 40; i += 1) {
      const revs = i / 40;
      const x = toX(revs);
      const y = toY(powerOf(base, revs));
      if (i === 0) stock.moveTo(x, y);
      else stock.lineTo(x, y);
    }
    stock.stroke();

    // The same car now, which sweeps in when the drum is run.
    const curve = tunedCanvas.getContext('2d');
    curve.setTransform(ratio, 0, 0, ratio, 0, 0);
    curve.clearRect(0, 0, width, height);
    curve.strokeStyle = '#ff8a3d';
    curve.lineWidth = 3;
    curve.beginPath();
    for (let i = 0; i <= 40; i += 1) {
      const revs = i / 40;
      const x = toX(revs);
      const y = toY(powerOf(tuned, revs));
      if (i === 0) curve.moveTo(x, y);
      else curve.lineTo(x, y);
    }
    curve.stroke();
  };

  draw();

  const observer = new ResizeObserver(() => draw());
  observer.observe(graph);

  function sweep() {
    tunedCanvas.classList.remove('swept');
    void tunedCanvas.offsetWidth;
    tunedCanvas.classList.add('swept');
  }

  function close() {
    observer.disconnect();
    panel.remove();
    if (onClose) onClose();
  }

  return { close, primary: sweep };
}
