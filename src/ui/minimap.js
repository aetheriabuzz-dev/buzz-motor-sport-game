// The corner map: the street grid, the route, the checkpoint, the rival and the
// car you are driving, drawn into a small 2D canvas over the world.

const SPAN = 480;

export class Minimap {
  constructor(size = 116) {
    this.size = size;
    this.canvas = document.createElement('canvas');
    this.canvas.className = 'bm-minimap';

    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = size * ratio;
    this.canvas.height = size * ratio;

    this.context = this.canvas.getContext('2d');
    this.context.scale(ratio, ratio);

    document.getElementById('hud').appendChild(this.canvas);
  }

  world(x, z) {
    const scale = this.size / SPAN;
    return [(x + SPAN / 2) * scale, (z + SPAN / 2) * scale];
  }

  draw({ route, checkpoint, rival, pickup, player, strip }) {
    const ctx = this.context;
    const size = this.size;
    ctx.clearRect(0, 0, size, size);

    ctx.fillStyle = 'rgba(14, 9, 22, 0.62)';
    ctx.fillRect(0, 0, size, size);

    ctx.strokeStyle = 'rgba(255, 214, 122, 0.16)';
    ctx.lineWidth = 1;
    for (let i = -3; i <= 3; i += 1) {
      const [x] = this.world(i * 60, 0);
      const [, z] = this.world(0, i * 60);
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, size);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, z);
      ctx.lineTo(size, z);
      ctx.stroke();
    }

    if (route) {
      ctx.strokeStyle = 'rgba(255, 138, 61, 0.9)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      route.forEach((point, index) => {
        const [x, z] = this.world(point[0], point[1]);
        if (index === 0) ctx.moveTo(x, z);
        else ctx.lineTo(x, z);
      });
      ctx.closePath();
      ctx.stroke();
    }

    // The return road at the strip: out past the finish line, round the shoulders
    // and back to the start line, so a car that has just run is taken round it.
    if (strip && strip.length > 1) {
      ctx.strokeStyle = 'rgba(255, 194, 61, 0.55)';
      ctx.lineWidth = 1.4;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      strip.forEach((point, index) => {
        const [x, z] = this.world(point[0], point[1]);
        if (index === 0) ctx.moveTo(x, z);
        else ctx.lineTo(x, z);
      });
      ctx.stroke();
      ctx.setLineDash([]);
    }

    if (checkpoint) {
      const [x, z] = this.world(checkpoint.x, checkpoint.z);
      ctx.fillStyle = '#58e0ff';
      ctx.beginPath();
      ctx.arc(x, z, 3.4, 0, Math.PI * 2);
      ctx.fill();
    }

    if (rival) {
      const [x, z] = this.world(rival.x, rival.z);
      ctx.fillStyle = '#ff4d5e';
      ctx.beginPath();
      ctx.arc(x, z, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    if (pickup) {
      const [x, z] = this.world(pickup.x, pickup.z);
      ctx.fillStyle = pickup.kind === 'nitro' ? '#58e0ff' : '#ffc23d';
      ctx.beginPath();
      ctx.arc(x, z, 2.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    if (player) {
      const [x, z] = this.world(player.x, player.z);
      ctx.save();
      ctx.translate(x, z);
      // The arrow points up the canvas before the turn, so a heading of zero
      // (facing +Z, straight down the map) needs half a turn.
      ctx.rotate(Math.PI - player.heading);
      ctx.beginPath();
      ctx.moveTo(0, -5);
      ctx.lineTo(3.2, 3.6);
      ctx.lineTo(0, 2);
      ctx.lineTo(-3.2, 3.6);
      ctx.closePath();
      ctx.fillStyle = '#fff3d0';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 194, 61, 0.9)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.restore();
    }
  }
}
