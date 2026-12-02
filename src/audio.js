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
  }

  // ---- the frame ---------------------------------------------------------

  /// `revs` is 0 at a standstill and 1 at the top of the car's speed, `drift`
  /// is how hard the tyres are sliding, `boosting` is the nitrous tank, and
  /// `missing` is a wrecked engine dropping out for a moment.
  update(dt, { revs = 0, drift = 0, boosting = false, missing = false } = {}) {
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

    this.scheduleRadio();
    this.scheduleBand();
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
      this.context.close();
    } catch (error) {
      // A voice that had already stopped is not worth a second thought.
    }

    this.context = null;
  }
}
