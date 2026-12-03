# Buzz2-MotorSport

An open-world Compton street racer in Three.js: free roam the city in a purple coupe
with gold stripes, race the four routes, run the quarter mile at the drag strip and open
the shop's garage between nights. Everything is plain HTML, CSS and ES modules with
Three.js vendored in the repository — no build step, no server, no dependencies to
install.

## Play it on the web

**Play now, no sign-in, on any computer:**
<https://raw.githack.com/aetheriabuzz-dev/buzz-motor-sport-game/main/index.html> —
tap **Open the page** on the one page that comes first, and the game loads from the
public repository exactly as it stands on `main`.

- **GitHub Pages:** <https://aetheriabuzz-dev.github.io/buzz-motor-sport-game/> — served
  from the `gh-pages` branch, which `.github/workflows/pages.yml` rewrites on every push to
  `main`. Pages has to be switched on once for the repository: **Settings → Pages →
  Source: Deploy from a branch → Branch: `gh-pages` / (root) → Save**. A workflow token
  cannot do that step itself; only the repository's owner can.
- **From a download:** `index.html` is the game, so opening it from the folder works too.
  The import map, `src/`, `styles/` and `vendor/` all load over relative paths, so there is
  nothing to configure and nothing that reaches off-device.

## Controls on a computer

| Control | What it does |
| --- | --- |
| **W A S D** or the arrow keys | Drive — the arrow keys, or W and S, are the pedals |
| **Space** | Handbrake, for a drift or a burnout |
| **Shift** | Nitrous |
| **Enter** | Start the race, or take the card's button |
| **Escape** or **P** | Pause, and resume |
| **G** | The garage |
| **M** | The map of Compton |
| **C** | Photo mode, or put the camera in the shop back where it was |
| **V** | The view: over the shoulder, off the hood, or at the bumper |
| **H** / **F** | The horn / a flash of the headlights |
| **R** | Restart the run |
| **Game pad** | Left stick steers, the triggers are the gas and the brake, A the handbrake, B the bottle, X the horn, Y the lamps, the shoulders the view and the shutter, Start pauses |

A mouse is read as a finger is: the menus work by tap, by click and by key alike.

## Files

```
index.html        the page, the import map and the one module that starts the game
game.json         the game's name, version and engine
src/main.js       the renderer, the camera and the frame loop
src/input.js      every device's intentions: keys, touch pads and a game pad
src/scenes/       the title showroom and the city, one scene at a time
src/game/         the cars, the city, the crew, the races, the strip and the night's places
src/ui/           the interface: the garage's boards and cards, the map and the ticker
styles/main.css   the whole look, the HUD and every board
vendor/three/     Three.js r185, vendored so nothing loads from off the device
assets/icon.png   the game's icon
```

## Notes and limits

- Everything runs client side; there is no save on a server. The career is kept in the
  browser's own storage, so a new browser or a cleared cache starts a new career.
- Physics is deliberately simple: arcade movement with boxes and distances, not a rigid body
  simulation.
- Sound needs one tap, a click or a button on the page before a browser will play it.
