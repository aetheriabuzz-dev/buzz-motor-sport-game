// The sound of the city, built from the Web Audio API at the moment it plays.
//
// Nothing is loaded from disk: the engine is two oscillators through a moving
// filter, the tyres and the nitrous are shaped noise, and each radio station
// plays its own synthesized bassline and drum pattern from a step sequencer.
//
// A browser will not start audio until the player has touched the page, so the
// context is created when the scene is (inside the tap that started the game)
// and resumed again on the next gesture, which is what a web view needs.

// Sixteenth notes per station. The bass pattern is the melody, in semitones
// from the station's root; a null is a rest.
const STATIONS = [
  {
    name: 'West Coast',
    stepDuration: 60 / 92 / 4,
    root: 55,
    bassType: 'sine',
    bassLevel: 0.5,
    bassLength: 0.34,
    kickLevel: 0.9,
    hatLevel: 0.16,
    pattern: {
      bass: [0, null, 0, null, null, 0, null, 3, 0, null, 0, null, null, 5, null, 7],
      kick: [1, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 1, 0],
      snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
      hat: [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 1]
    }
  },
  {
    name: 'Lowrider Oldies',
    stepDuration: 60 / 84 / 4,
    root: 82,
    bassType: 'triangle',
    bassLevel: 0.42,
    bassLength: 0.55,
    kickLevel: 0.7,
    hatLevel: 0.1,
    pattern: {
      bass: [0, null, null, 3, null, 4, null, 5, 7, null, null, 4, null, 3, null, 2],
      kick: [1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0],
      snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1],
      hat: [0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 0, 1]
    }
  },
  {
    name: 'Hype',
    stepDuration: 60 / 140 / 4,
    root: 55,
    bassType: 'sawtooth',
    bassLevel: 0.36,
    bassLength: 0.16,
    kickLevel: 1,
    hatLevel: 0.12,
    pattern: {
      bass: [0, 0, null, 0, 3, 0, null, 5, 0, 0, null, 0, 7, 5, null, 3],
      kick: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0],
      snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1],
      hat: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1]
    }
  }
];

// The band on the stage at the strip: its own lo-fi pattern, played between
// runs while the strip is quiet and dropped the moment the tree falls.
const BAND = {
  stepDuration: 60 / 96 / 4,
  root: 49,
  bassType: 'square',
  bassLevel: 0.42,
  bassLength: 0.34,
  kickLevel: 0.6,
  hatLevel: 0.1,
  pattern: {
    bass: [0, null, 3, null, 5, null, 3, null, 7, null, 5, 3, null, 0, null, 2],
    kick: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
    snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1],
    hat: [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 1]
  }
};

// The intermission reel at the drive-in: a jaunty little tune of its own, heard
// over the car radio through the adverts and the cartoon between the picture and
// the late showing.
const JINGLE = {
  stepDuration: 60 / 152 / 4,
  root: 132,
  bassType: 'triangle',
  bassLevel: 0.5,
  bassLength: 0.2,
  kickLevel: 0.4,
  hatLevel: 0.24,
  pattern: {
    bass: [0, 4, 7, 4, 0, 4, 7, 12, 0, 4, 7, 4, 5, 4, 2, 0],
    kick: [1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1, 0, 0, 1, 0],
    snare: [0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 1],
    hat: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1]
  }
};

export class GameAudio {
  constructor() {
    this.context = null;
    this.stations = STATIONS;
    this.stationIndex = 0;
    this.radioFaded = true;
    this.step = 0;
    this.nextStepTime = 0;
    this.attached = false;

    // The band on the stage: how far up it is, where its pattern is, and when
    // the next step of it is played.
    this.bandGain = null;
    this.bandLevel = 0;
    this.bandStep = 0;
    this.bandNextTime = 0;

    // The intermission reel: how loud its jaunty tune is, where the pattern is,
    // and when the next step of it is played.
    this.jingleGain = null;
    this.jingleLevel = 0;
    this.jingleStep = 0;
    this.jingleNextTime = 0;
  }

  // ---- setup -------------------------------------------------------------

  attach() {
    if (this.attached) return;
    this.attached = true;

    this.unlock = () => {
      const context = this.ensure();
      if (context && context.state === 'suspended') context.resume().catch(() => {});
    };

    window.addEventListener('pointerdown', this.unlock);
    window.addEventListener('keydown', this.unlock);

    // The scene is made inside the tap that leaves the menu, so the first
    // attempt here is already a gesture.
    this.unlock();
  }

  detach() {
    if (!this.attached) return;
    this.attached = false;
    window.removeEventListener('pointerdown', this.unlock);
    window.removeEventListener('keydown', this.unlock);
  }

  ensure() {
    if (this.context) return this.context;

    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return null;

    try {
      this.context = new Ctor();
      this.master = this.context.createGain();
      this.master.gain.value = 0.9;
      this.master.connect(this.context.destination);

      this.noise = this.noiseBuffer();
      this.buildEngine();
      this.buildNoiseVoices();
      this.buildRadio();
    } catch (error) {
      // No audio is a run without sound, never a broken game.
      this.context = null;
    }

    return this.context;
  }

  noiseBuffer() {
    const length = Math.floor(this.context.sampleRate * 1.2);
    const buffer = this.context.createBuffer(1, length, this.context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
    return buffer;
  }

  buildEngine() {
    const context = this.context;

    this.engineGain = context.createGain();
    this.engineGain.gain.value = 0;
    this.engineGain.connect(this.master);

    this.engineFilter = context.createBiquadFilter();
    this.engineFilter.type = 'lowpass';
    this.engineFilter.frequency.value = 460;
    this.engineFilter.Q.value = 5;
    this.engineFilter.connect(this.engineGain);

    this.engineOsc = context.createOscillator();
    this.engineOsc.type = 'sawtooth';
    this.engineOsc.frequency.value = 46;
    this.engineOsc.connect(this.engineFilter);
    this.engineOsc.start();

    this.engineHarmonic = context.createOscillator();
    this.engineHarmonic.type = 'square';
    this.engineHarmonic.frequency.value = 92;
    const harmonicGain = context.createGain();
    harmonicGain.gain.value = 0.32;
    this.engineHarmonic.connect(harmonicGain);
    harmonicGain.connect(this.engineFilter);
    this.engineHarmonic.start();

    // The lope of an engine at idle, faster as the revs come up.
    this.engineLfo = context.createOscillator();
    this.engineLfo.type = 'sine';
    this.engineLfo.frequency.value = 6;
    this.engineLfoGain = context.createGain();
    this.engineLfoGain.gain.value = 0.012;
    this.engineLfo.connect(this.engineLfoGain);
    this.engineLfoGain.connect(this.engineGain.gain);
    this.engineLfo.start();
  }

  buildNoiseVoices() {
    const context = this.context;

    // Tyres, squealing through a narrow band.
    this.squeal = context.createBufferSource();
    this.squeal.buffer = this.noise;
    this.squeal.loop = true;
    this.squealFilter = context.createBiquadFilter();
    this.squealFilter.type = 'bandpass';
    this.squealFilter.frequency.value = 1900;
    this.squealFilter.Q.value = 7;
    this.squealGain = context.createGain();
    this.squealGain.gain.value = 0;
    this.squeal.connect(this.squealFilter);
    this.squealFilter.connect(this.squealGain);
    this.squealGain.connect(this.master);
    this.squeal.start();

    // Nitrous, a wash of noise that opens up while the tank does.
    this.whoosh = context.createBufferSource();
    this.whoosh.buffer = this.noise;
    this.whoosh.loop = true;
    this.whooshFilter = context.createBiquadFilter();
    this.whooshFilter.type = 'bandpass';
    this.whooshFilter.frequency.value = 700;
    this.whooshFilter.Q.value = 1.2;
    this.whooshGain = context.createGain();
    this.whooshGain.gain.value = 0;
    this.whoosh.connect(this.whooshFilter);
    this.whooshFilter.connect(this.whooshGain);
    this.whooshGain.connect(this.master);
    this.whoosh.start();

    // Water thrown off the tyres on a wet road, a hiss of spray high up under
    // the arches that the car draws out as it goes.
    this.hiss = context.createBufferSource();
    this.hiss.buffer = this.noise;
    this.hiss.loop = true;
    this.hissFilter = context.createBiquadFilter();
    this.hissFilter.type = 'highpass';
    this.hissFilter.frequency.value = 2400;
    this.hissGain = context.createGain();
    this.hissGain.gain.value = 0;
    this.hiss.connect(this.hissFilter);
    this.hissFilter.connect(this.hissGain);
    this.hissGain.connect(this.master);
    this.hiss.start();
  }

  buildRadio() {
    this.radioGain = this.context.createGain();
    this.radioGain.gain.value = 0;
    this.radioGain.connect(this.master);

    // The band on the stage at the strip has a bus of its own, so it is heard
    // whether the radio is on or off.
    this.bandGain = this.context.createGain();
    this.bandGain.gain.value = 0;
    this.bandGain.connect(this.master);

    // The intermission reel at the drive-in has one as well, so its jaunty tune is
    // heard over the car radio with the picture off.
    this.jingleGain = this.context.createGain();
    this.jingleGain.gain.value = 0;
    this.jingleGain.connect(this.master);
  }

  // ---- the frame ---------------------------------------------------------

  /// `revs` is 0 at a standstill and 1 at the top of the car's speed, `drift`
  /// is how hard the tyres are sliding, `boosting` is the nitrous tank,
  /// `missing` is a wrecked engine dropping out for a moment, and `hiss` is the
  /// water thrown off the tyres, from a dry road at 0 to a soaked one at 1.
  update(dt, { revs = 0, drift = 0, boosting = false, missing = false, hiss = 0 } = {}) {
    const context = this.context;
    if (!context) return;

    const now = context.currentTime;

    const frequency = 44 + revs * 168;
    this.engineOsc.frequency.setTargetAtTime(frequency, now, 0.06);
    this.engineHarmonic.frequency.setTargetAtTime(frequency * 2.01, now, 0.06);
    this.engineFilter.frequency.setTargetAtTime(420 + revs * 1500, now, 0.08);

    // A wrecked engine cuts in and out under the revs, and comes back to the
    // rumble once the panels are straight.
    this.engineGain.gain.setTargetAtTime(
      missing ? 0.006 : 0.045 + revs * 0.15,
      now,
      missing ? 0.02 : 0.08
    );

    this.engineLfo.frequency.setTargetAtTime(6 + revs * 22, now, 0.1);
    this.engineLfoGain.gain.setTargetAtTime(0.012 + revs * 0.03, now, 0.1);

    this.squealGain.gain.setTargetAtTime(drift * 0.22, now, 0.06);
    this.squealFilter.frequency.setTargetAtTime(1500 + drift * 1200, now, 0.1);

    this.whooshGain.gain.setTargetAtTime(boosting ? 0.16 : 0, now, boosting ? 0.06 : 0.25);
    this.whooshFilter.frequency.setTargetAtTime(boosting ? 2100 : 700, now, 0.2);

    // The spray comes up with the water and opens out higher as more of it is
    // thrown, and is gone by the time the road is dry.
    this.hissGain.gain.setTargetAtTime(hiss * 0.12, now, hiss > 0 ? 0.1 : 0.25);
    this.hissFilter.frequency.setTargetAtTime(1800 + hiss * 2600, now, 0.15);

    this.scheduleRadio();
    this.scheduleBand();
    this.scheduleJingle();
  }

  scheduleRadio() {
    if (this.radioFaded || this.stationIndex === 0) return;

    const context = this.context;
    const station = this.stations[this.stationIndex - 1];
    if (!station) return;

    if (this.nextStepTime < context.currentTime - 0.1) {
      this.nextStepTime = context.currentTime + 0.05;
    }

    const horizon = context.currentTime + 0.2;
    while (this.nextStepTime < horizon) {
      this.playStep(station, this.step, this.nextStepTime);
      this.nextStepTime += station.stepDuration;
      this.step = (this.step + 1) % station.pattern.bass.length;
    }
  }

  // ---- the band on the stage ---------------------------------------------

  /// The band on the stage at the strip, heard out over the engine from the
  /// line: it plays between runs and goes quiet the moment the tree drops. The
  /// volume is how loud it is heard, from nothing when it is quiet to 1 at the
  /// stage.
  setBand(volume) {
    if (!this.context || !this.bandGain) return;

    const level = Math.max(0, Math.min(1, volume));
    if (Math.abs(level - this.bandLevel) < 0.04) return;

    this.bandLevel = level;
    this.bandGain.gain.setTargetAtTime(0.36 * level, this.context.currentTime, 0.12);
  }

  scheduleBand() {
    if (!this.context || !this.bandGain || this.bandLevel <= 0.001) return;

    const context = this.context;
    if (this.bandNextTime < context.currentTime - 0.1) {
      this.bandNextTime = context.currentTime + 0.05;
    }

    const horizon = context.currentTime + 0.2;
    while (this.bandNextTime < horizon) {
      this.playStep(BAND, this.bandStep, this.bandNextTime, this.bandGain);
      this.bandNextTime += BAND.stepDuration;
      this.bandStep = (this.bandStep + 1) % BAND.pattern.bass.length;
    }
  }

  // ---- the intermission reel ----------------------------------------------

  /// The jaunty tune of the intermission reel at the drive-in, heard over the car
  /// radio through the adverts and the cartoon between the picture and the late
  /// showing. The volume is how loud it is heard, from nothing when the reel is not
  /// running to 1 at the screen.
  setJingle(volume) {
    if (!this.context || !this.jingleGain) return;

    const level = Math.max(0, Math.min(1, volume));
    if (Math.abs(level - this.jingleLevel) < 0.04) return;

    this.jingleLevel = level;
    this.jingleGain.gain.setTargetAtTime(0.3 * level, this.context.currentTime, 0.14);
  }

  scheduleJingle() {
    if (!this.context || !this.jingleGain || this.jingleLevel <= 0.001) return;

    const context = this.context;
    if (this.jingleNextTime < context.currentTime - 0.1) {
      this.jingleNextTime = context.currentTime + 0.05;
    }

    const horizon = context.currentTime + 0.2;
    while (this.jingleNextTime < horizon) {
      this.playStep(JINGLE, this.jingleStep, this.jingleNextTime, this.jingleGain);
      this.jingleNextTime += JINGLE.stepDuration;
      this.jingleStep = (this.jingleStep + 1) % JINGLE.pattern.bass.length;
    }
  }

  // ---- the stations ------------------------------------------------------

  /// Off, then the three stations, then off again. Returns the name that is
  /// playing, or null when the radio is off.
  cycleStation() {
    if (!this.ensure()) return null;

    this.stationIndex = (this.stationIndex + 1) % (this.stations.length + 1);
    const station = this.stations[this.stationIndex - 1];

    if (!station) {
      this.fadeOutRadio(0.35);
      return null;
    }

    this.step = 0;
    this.nextStepTime = this.context.currentTime + 0.08;
    this.radioFaded = false;
    this.radioGain.gain.setTargetAtTime(0.35, this.context.currentTime, 0.25);
    return station.name;
  }

  fadeOutRadio(seconds = 1.2) {
    if (!this.context) return;
    this.radioFaded = true;
    this.radioGain.gain.setTargetAtTime(0, this.context.currentTime, seconds / 3);
  }

  fadeInRadio() {
    if (!this.context || this.stationIndex === 0 || !this.radioFaded) return;
    this.radioFaded = false;
    this.step = 0;
    this.nextStepTime = this.context.currentTime + 0.1;
    this.radioGain.gain.setTargetAtTime(0.35, this.context.currentTime, 0.35);
  }

  /// The short two-tone blip of a police radio, so a chase is heard before it
  /// is seen.
  beep() {
    const context = this.context;
    if (!context) return;

    const now = context.currentTime;

    const osc = context.createOscillator();
    osc.type = 'square';
    osc.frequency.setValueAtTime(880, now);
    osc.frequency.setValueAtTime(1320, now + 0.09);

    const gain = context.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.1, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);

    osc.connect(gain);
    gain.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.2);
  }

  /// The hour struck on the clock of the night: a low bell of two tones, a fifth
  /// apart, rung out over the engine and the radio. `level` is how loud it is
  /// heard, soft through the sunset and louder once the night is in.
  bell(level = 1) {
    const context = this.context;
    if (!context) return;

    const now = context.currentTime;
    const volume = Math.max(0.05, Math.min(1, level)) * 0.15;

    for (const [frequency, share, length] of [[196, 1, 1.9], [294, 0.55, 1.4]]) {
      const osc = context.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(frequency, now);

      // The tone dies away slowly the way a bell does, and the second tone under
      // it is shorter, so the hour is heard as two tones rather than as one.
      const gain = context.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(volume * share, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + length);

      osc.connect(gain);
      gain.connect(this.master);
      osc.start(now);
      osc.stop(now + length + 0.05);
    }
  }

  /// The crack of the exhaust when the throttle is lifted at revs: a short
  /// bright burst of noise over a low thump under it.
  crack() {
    const context = this.context;
    if (!context || !this.noise) return;

    const now = context.currentTime;

    const source = context.createBufferSource();
    source.buffer = this.noise;

    const filter = context.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1700, now);
    filter.frequency.exponentialRampToValueAtTime(420, now + 0.12);
    filter.Q.value = 1.1;

    const gain = context.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.22, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    source.start(now);
    source.stop(now + 0.18);

    const osc = context.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(96, now);
    osc.frequency.exponentialRampToValueAtTime(44, now + 0.1);

    const thump = context.createGain();
    thump.gain.setValueAtTime(0.0001, now);
    thump.gain.exponentialRampToValueAtTime(0.14, now + 0.008);
    thump.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);

    osc.connect(thump);
    thump.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  /// The hiss of the bottle purging out of the nose after a long pull.
  purge() {
    const context = this.context;
    if (!context || !this.noise) return;

    const now = context.currentTime;

    const source = context.createBufferSource();
    source.buffer = this.noise;

    const filter = context.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(2600, now);
    filter.Q.value = 0.7;

    const gain = context.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.14, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.55);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    source.start(now);
    source.stop(now + 0.6);
  }

  /// The shutter of every camera in the game: the mirror going up as a bright
  /// click, and the film winding on as a softer tick just behind it. It goes
  /// straight to the master, so it is heard over the engine and the radio, and
  /// every shot is given nodes of its own rather than a voice held open for it,
  /// so two shots in a row are heard as two clicks and never as one longer one.
  shutter() {
    const context = this.context;
    if (!context || !this.noise) return;

    const now = context.currentTime;

    // The mirror going up: a click of noise off the top of the screen.
    const source = context.createBufferSource();
    source.buffer = this.noise;

    const filter = context.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(3400, now);
    filter.Q.value = 1.5;

    const gain = context.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.26, now + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    source.start(now);
    source.stop(now + 0.07);

    // The film winding on: a softer tick a moment behind the click, so the
    // sound is read as a shutter rather than as a switch.
    const wind = context.createOscillator();
    wind.type = 'square';
    wind.frequency.setValueAtTime(1240, now + 0.035);

    const tick = context.createGain();
    tick.gain.setValueAtTime(0.0001, now + 0.035);
    tick.gain.exponentialRampToValueAtTime(0.06, now + 0.045);
    tick.gain.exponentialRampToValueAtTime(0.0001, now + 0.1);

    wind.connect(tick);
    tick.connect(this.master);
    wind.start(now + 0.035);
    wind.stop(now + 0.11);
  }

  /// The horn, out over the engine: two tones held together in a short blast.
  horn() {
    const context = this.context;
    if (!context) return;

    const now = context.currentTime;

    const gain = context.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.17, now + 0.02);
    gain.gain.setValueAtTime(0.17, now + 0.4);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.52);
    gain.connect(this.master);

    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 1800;
    filter.connect(gain);

    for (const frequency of [392, 466]) {
      const osc = context.createOscillator();
      osc.type = 'square';
      osc.frequency.value = frequency;
      osc.connect(filter);
      osc.start(now);
      osc.stop(now + 0.54);
    }
  }

  /// The fill the crew takes at the pumps, heard from the line: the nozzle
  /// clunking into the filler neck and the ticks of the tank filling behind it,
  /// out over the engine and the radio like the rest of the night.
  pump() {
    const context = this.context;
    if (!context || !this.noise) return;

    const now = context.currentTime;

    // The nozzle going in: a dull clunk of metal on the neck of the tank.
    const clunk = context.createBufferSource();
    clunk.buffer = this.noise;

    const clunkFilter = context.createBiquadFilter();
    clunkFilter.type = 'lowpass';
    clunkFilter.frequency.value = 420;

    const clunkGain = context.createGain();
    clunkGain.gain.setValueAtTime(0.0001, now);
    clunkGain.gain.exponentialRampToValueAtTime(0.2, now + 0.012);
    clunkGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);

    clunk.connect(clunkFilter);
    clunkFilter.connect(clunkGain);
    clunkGain.connect(this.master);
    clunk.start(now);
    clunk.stop(now + 0.18);

    // The tank filling: a few ticks a little apart behind the clunk.
    for (let i = 0; i < 3; i += 1) {
      const at = now + 1.1 + i * 0.55;

      const tick = context.createBufferSource();
      tick.buffer = this.noise;

      const filter = context.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 2200;
      filter.Q.value = 2.4;

      const gain = context.createGain();
      gain.gain.setValueAtTime(0.0001, at);
      gain.gain.exponentialRampToValueAtTime(0.07, at + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.05);

      tick.connect(filter);
      filter.connect(gain);
      gain.connect(this.master);
      tick.start(at);
      tick.stop(at + 0.06);
    }
  }

  /// The door of one of the crew's cars, as it is called out of the shop's
  /// forecourt or sent home again: the thunk of a door swinging shut and the
  /// latch catching behind it, out over the engine and the radio. Each car gets
  /// nodes of its own, so two of them called out together are heard as two
  /// doors rather than as one longer thunk.
  door(delay = 0) {
    const context = this.context;
    if (!context || !this.noise) return;

    const now = context.currentTime + Math.max(0, Number(delay) || 0);

    // The door swinging shut: a dull thunk of the body onto its seal.
    const source = context.createBufferSource();
    source.buffer = this.noise;

    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(300, now);
    filter.Q.value = 1.2;

    const gain = context.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.2, now + 0.014);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.2);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    source.start(now);
    source.stop(now + 0.22);

    // The latch catching: a small click a moment behind the thunk, so the door
    // is heard as a door rather than as a knock.
    const latch = context.createOscillator();
    latch.type = 'square';
    latch.frequency.setValueAtTime(180, now + 0.03);

    const click = context.createGain();
    click.gain.setValueAtTime(0.0001, now + 0.03);
    click.gain.exponentialRampToValueAtTime(0.045, now + 0.038);
    click.gain.exponentialRampToValueAtTime(0.0001, now + 0.07);

    latch.connect(click);
    click.connect(this.master);
    latch.start(now + 0.03);
    latch.stop(now + 0.08);
  }

  /// The roller door of the shop: a low two-tone chime as it rolls up, heard out
  /// over the forecourt and onto the street, and a softer one as it rolls down, so
  /// the shop opening is heard before its lights come on. The two tones are struck
  /// one after the other rather than together, which is what makes it a chime of a
  /// door rather than a bell of the city.
  chime(up = true, delay = 0) {
    const context = this.context;
    if (!context) return;

    const now = context.currentTime + Math.max(0, Number(delay) || 0);

    // Rolling up it rings out over the forecourt and onto the street; rolling down
    // it is the softer one, so a door closing is heard without being announced.
    const level = up ? 0.075 : 0.038;

    for (const [index, frequency] of [330, 262].entries()) {
      const at = now + index * 0.2;

      const osc = context.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(frequency, at);

      // Struck and left to ring out rather than held, so the two tones are heard
      // as two notes of a door rather than as one long hum over the engine.
      const gain = context.createGain();
      gain.gain.setValueAtTime(0.0001, at);
      gain.gain.exponentialRampToValueAtTime(level, at + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.46);

      // The top of the chime is taken off, so it is heard low and soft over the
      // engine and the radio rather than ringing over the street.
      const filter = context.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 1800;

      osc.connect(gain);
      gain.connect(filter);
      filter.connect(this.master);

      osc.start(at);
      osc.stop(at + 0.5);
    }
  }

  /// The set in the car keyed on the CB radio, out on the road behind the player:
  /// a click of the switch and a short squelch of static as the set opens, and
  /// another click as it is let go. The crew's answer is the same set heard a
  /// moment later, so the two are a conversation rather than a radio held open.
  radio(delay = 0) {
    const context = this.context;
    if (!context || !this.noise) return;

    const now = context.currentTime + Math.max(0, Number(delay) || 0);

    // The switch: a small click of the set being keyed, higher than the latch of
    // a door so it is heard as a radio rather than as the car.
    const key = context.createOscillator();
    key.type = 'square';
    key.frequency.setValueAtTime(640, now);

    const keyGain = context.createGain();
    keyGain.gain.setValueAtTime(0.0001, now);
    keyGain.gain.exponentialRampToValueAtTime(0.035, now + 0.006);
    keyGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.05);

    key.connect(keyGain);
    keyGain.connect(this.master);
    key.start(now);
    key.stop(now + 0.06);

    // The squelch: a short burst of static as the set opens, taken thin and high
    // so it is heard as a radio and not as the road under the car.
    const source = context.createBufferSource();
    source.buffer = this.noise;

    const filter = context.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1600;
    filter.Q.value = 1.4;

    const gain = context.createGain();
    gain.gain.setValueAtTime(0.0001, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.075, now + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    source.start(now + 0.02);
    source.stop(now + 0.24);

    // Let go: a click a moment after the squelch, so it is heard as a set keyed
    // for a moment rather than as static left hanging over the engine.
    const out = context.createOscillator();
    out.type = 'square';
    out.frequency.setValueAtTime(480, now + 0.26);

    const outGain = context.createGain();
    outGain.gain.setValueAtTime(0.0001, now + 0.26);
    outGain.gain.exponentialRampToValueAtTime(0.028, now + 0.266);
    outGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.31);

    out.connect(outGain);
    outGain.connect(this.master);
    out.start(now + 0.26);
    out.stop(now + 0.32);
  }

  /// The engine of one of the crew's cars turning over and catching as it pulls
  /// out of the rows at the drive-in: a starter motor whirring low down and then
  /// the engine catching under it and settling to a low idle. Each car gets nodes
  /// of its own, so a row of them pulling out one behind another is heard as a
  /// row of engines rather than as one longer one.
  ignition(delay = 0) {
    const context = this.context;
    if (!context) return;

    const now = context.currentTime + Math.max(0, Number(delay) || 0);

    // The starter motor: a flat whirr low down, turning the engine over.
    const starter = context.createOscillator();
    starter.type = 'sawtooth';
    starter.frequency.setValueAtTime(58, now);
    starter.frequency.linearRampToValueAtTime(74, now + 0.56);

    const whirr = context.createBiquadFilter();
    whirr.type = 'lowpass';
    whirr.frequency.setValueAtTime(420, now);
    whirr.Q.value = 1.6;

    const turn = context.createGain();
    turn.gain.setValueAtTime(0.0001, now);
    turn.gain.exponentialRampToValueAtTime(0.07, now + 0.06);
    turn.gain.setValueAtTime(0.07, now + 0.5);
    turn.gain.exponentialRampToValueAtTime(0.0001, now + 0.58);

    starter.connect(whirr);
    whirr.connect(turn);
    turn.connect(this.master);
    starter.start(now);
    starter.stop(now + 0.6);

    // The engine catching: it holds a beat over the whirr and then drops to the
    // idle it sits at in the rows, so the car is heard leaving rather than
    // standing there with its engine running.
    const engine = context.createOscillator();
    engine.type = 'sawtooth';
    engine.frequency.setValueAtTime(38, now + 0.5);
    engine.frequency.linearRampToValueAtTime(48, now + 0.62);
    engine.frequency.linearRampToValueAtTime(42, now + 1.1);

    const body = context.createBiquadFilter();
    body.type = 'lowpass';
    body.frequency.setValueAtTime(320, now + 0.5);
    body.Q.value = 0.9;

    const idle = context.createGain();
    idle.gain.setValueAtTime(0.0001, now + 0.5);
    idle.gain.exponentialRampToValueAtTime(0.13, now + 0.62);
    idle.gain.exponentialRampToValueAtTime(0.0001, now + 1.6);

    engine.connect(body);
    body.connect(idle);
    idle.connect(this.master);
    engine.start(now + 0.5);
    engine.stop(now + 1.62);
  }

  /// The horn of the crew at the player, a short two-tone toot out over the
  /// engine and the radio: it is a smaller voice than the player's own horn, so
  /// the flash of their lights is heard as it is seen.
  toot() {
    const context = this.context;
    if (!context) return;

    const now = context.currentTime;

    const gain = context.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.11, now + 0.015);
    gain.gain.setValueAtTime(0.11, now + 0.12);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.19);
    gain.connect(this.master);

    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 2400;
    filter.connect(gain);

    for (const frequency of [523, 622]) {
      const osc = context.createOscillator();
      osc.type = 'square';
      osc.frequency.value = frequency;
      osc.connect(filter);
      osc.start(now);
      osc.stop(now + 0.21);
    }
  }

  /// The dockside when a jump comes down on all four wheels: a short swell of
  /// voices with two whistles over the top of it.
  cheer() {
    const context = this.context;
    if (!context || !this.noise) return;

    const now = context.currentTime;

    const source = context.createBufferSource();
    source.buffer = this.noise;
    source.loop = true;

    const filter = context.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(760, now);
    filter.frequency.linearRampToValueAtTime(1250, now + 0.5);
    filter.frequency.linearRampToValueAtTime(820, now + 1.1);
    filter.Q.value = 0.9;

    const gain = context.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.2, now + 0.16);
    gain.gain.setValueAtTime(0.2, now + 0.5);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.2);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    source.start(now);
    source.stop(now + 1.25);

    // The whistles out of the crowd over the swell of it.
    for (const [frequency, delay] of [[1850, 0.1], [2400, 0.28]]) {
      const osc = context.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(frequency, now + delay);
      osc.frequency.exponentialRampToValueAtTime(frequency * 1.35, now + delay + 0.22);

      const whistle = context.createGain();
      whistle.gain.setValueAtTime(0.0001, now + delay);
      whistle.gain.exponentialRampToValueAtTime(0.05, now + delay + 0.04);
      whistle.gain.exponentialRampToValueAtTime(0.0001, now + delay + 0.26);

      osc.connect(whistle);
      whistle.connect(this.master);
      osc.start(now + delay);
      osc.stop(now + delay + 0.3);
    }
  }

  /// The voice down the PA horn on the tower: a buzz squeezed into two narrow
  /// bands so it comes out as a voice over the horn, heard over the engine.
  /// `volume` is how close the car is to the start line, and `seconds` how long
  /// the call is spoken for.
  pa(volume = 1, seconds = 0.5) {
    const context = this.context;
    if (!context || volume <= 0.01) return;

    const now = context.currentTime;
    const level = Math.min(1, volume) * 0.2;
    const length = Math.max(0.2, seconds);

    const osc = context.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(168, now);
    osc.frequency.linearRampToValueAtTime(152, now + length);

    // The voice wavers as it is spoken, so it is heard as a voice over a horn.
    const wobble = context.createOscillator();
    wobble.type = 'sine';
    wobble.frequency.setValueAtTime(6.5, now);

    const waver = context.createGain();
    waver.gain.setValueAtTime(16, now);
    wobble.connect(waver);
    waver.connect(osc.frequency);

    // Two narrow bands, one either side of a voice, squeeze the buzz into it.
    const voice = context.createBiquadFilter();
    voice.type = 'bandpass';
    voice.frequency.setValueAtTime(740, now);
    voice.frequency.linearRampToValueAtTime(620, now + length);
    voice.Q.value = 3.6;

    const mouth = context.createBiquadFilter();
    mouth.type = 'bandpass';
    mouth.frequency.setValueAtTime(1240, now);
    mouth.Q.value = 5;

    const gain = context.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(level, now + 0.02);
    gain.gain.setValueAtTime(level, now + length - 0.14);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + length);

    osc.connect(voice);
    voice.connect(mouth);
    mouth.connect(gain);
    gain.connect(this.master);

    osc.start(now);
    osc.stop(now + length + 0.05);
    wobble.start(now);
    wobble.stop(now + length + 0.05);
  }

  playStep(station, step, time, bus = this.radioGain) {
    const pattern = station.pattern;

    const note = pattern.bass[step];
    if (note !== null && note !== undefined) this.playBass(station, note, time, bus);
    if (pattern.kick[step]) this.playKick(station.kickLevel, time, bus);
    if (pattern.snare[step]) this.playSnare(time, bus);
    if (pattern.hat[step]) this.playHat(station.hatLevel, time, bus);
  }

  playBass(station, semitone, time, bus = this.radioGain) {
    const context = this.context;
    const frequency = station.root * Math.pow(2, semitone / 12);

    const osc = context.createOscillator();
    osc.type = station.bassType;
    osc.frequency.value = frequency;

    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 760;

    const gain = context.createGain();
    gain.gain.setValueAtTime(0, time);
    gain.gain.linearRampToValueAtTime(station.bassLevel, time + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, time + station.bassLength);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(bus);
    osc.start(time);
    osc.stop(time + station.bassLength + 0.05);
  }

  playKick(level, time, bus = this.radioGain) {
    const context = this.context;

    const osc = context.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(134, time);
    osc.frequency.exponentialRampToValueAtTime(44, time + 0.17);

    const gain = context.createGain();
    gain.gain.setValueAtTime(level, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.3);

    osc.connect(gain);
    gain.connect(bus);
    osc.start(time);
    osc.stop(time + 0.34);
  }

  playSnare(time, bus = this.radioGain) {
    const context = this.context;

    const source = context.createBufferSource();
    source.buffer = this.noise;

    const filter = context.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1800;
    filter.Q.value = 0.9;

    const gain = context.createGain();
    gain.gain.setValueAtTime(0.42, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.18);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(bus);
    source.start(time);
    source.stop(time + 0.22);
  }

  playHat(level, time, bus = this.radioGain) {
    const context = this.context;

    const source = context.createBufferSource();
    source.buffer = this.noise;

    const filter = context.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 7000;

    const gain = context.createGain();
    gain.gain.setValueAtTime(level, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.06);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(bus);
    source.start(time);
    source.stop(time + 0.09);
  }

  // ---- teardown ----------------------------------------------------------

  dispose() {
    this.detach();
    if (!this.context) return;

    try {
      this.engineOsc.stop();
      this.engineHarmonic.stop();
      this.engineLfo.stop();
      this.squeal.stop();
      this.whoosh.stop();
      this.hiss.stop();
      this.context.close();
    } catch (error) {
      // A voice that had already stopped is not worth a second thought.
    }

    this.context = null;
  }
}
