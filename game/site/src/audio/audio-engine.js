/**
 * The live procedural soundscape for The Rain Stops Here.
 *
 * No recording or network resource is required. Every ambience bed, musical
 * phrase and effect is synthesized with native Web Audio. The engine creates no
 * AudioContext until unlock() is called from a player gesture.
 */

import {
  MOTIFS,
  EIGHTH_SECONDS,
  BAR_SECONDS,
  SCENE_AMBIENCE_MIX,
  INSTRUMENT_RECIPES,
  buildMotifPhrase,
} from './offline-score.js';

const DEFAULT_VOLUMES = Object.freeze({
  master: 1,
  music: 0.72,
  effects: 0.86,
  ambience: 0.78,
  voice: 0.9,
});

// The synthesized mix runs hot at full slider: a fixed output trim after the
// user volume keeps both fresh journeys and older saves comfortable without
// changing the meaning of the 0..1 volume controls. Ducking is a separate
// gain node so a menu can quiet the mix and release it without touching the
// player's saved volumes.
const OUTPUT_TRIM = 0.4;
const DUCK_LEVEL = 0.22;
const DUCK_RAMP = 0.25;
const UNDUCK_RAMP = 0.35;

const SCENE_MIX = Object.freeze({
  station: Object.freeze({ noiseHz: 1150, noiseQ: 0.65, noiseGain: 0.125, rainGain: 0.18, droneHz: 55, droneGain: 0.026, oneShots: ['drip', 'chain', 'bird'] }),
  ward: Object.freeze({ noiseHz: 420, noiseQ: 0.8, noiseGain: 0.155, rainGain: 0.07, droneHz: 44, droneGain: 0.038, oneShots: ['bell', 'drip', 'splash'] }),
  canopy: Object.freeze({ noiseHz: 680, noiseQ: 0.55, noiseGain: 0.11, rainGain: 0.105, droneHz: 73.4, droneGain: 0.018, oneShots: ['organ', 'bird', 'drip'] }),
  lungworks: Object.freeze({ noiseHz: 150, noiseQ: 0.9, noiseGain: 0.18, rainGain: 0.015, droneHz: 38, droneGain: 0.052, oneShots: ['pressure', 'pipe', 'warning'] }),
  salt: Object.freeze({ noiseHz: 2200, noiseQ: 0.5, noiseGain: 0.07, rainGain: 0.008, droneHz: 65.4, droneGain: 0.014, oneShots: ['echo', 'drip'] }),
  orchard: Object.freeze({ noiseHz: 620, noiseQ: 0.65, noiseGain: 0.085, rainGain: 0.075, droneHz: 98, droneGain: 0.012, oneShots: ['bird', 'drip'] }),
  engine: Object.freeze({ noiseHz: 110, noiseQ: 0.9, noiseGain: 0.19, rainGain: 0.055, droneHz: 36.7, droneGain: 0.055, oneShots: ['pressure', 'pipe'] }),
  sound: Object.freeze({ noiseHz: 500, noiseQ: 0.7, noiseGain: 0.17, rainGain: 0.02, droneHz: 49, droneGain: 0.032, oneShots: ['splash', 'bird'] }),
  northIce: Object.freeze({ noiseHz: 1300, noiseQ: 0.6, noiseGain: 0.12, rainGain: 0.03, droneHz: 61.7, droneGain: 0.026, oneShots: ['ice', 'drip'] }),
  southCoast: Object.freeze({ noiseHz: 560, noiseQ: 0.7, noiseGain: 0.15, rainGain: 0.025, droneHz: 46, droneGain: 0.028, oneShots: ['bird', 'splash'] }),
  invariant: Object.freeze({ noiseHz: 300, noiseQ: 0.8, noiseGain: 0.065, rainGain: 0, droneHz: 100, droneGain: 0.006, oneShots: [], rainSuppressed: true }),
  title: Object.freeze({ noiseHz: 700, noiseQ: 0.6, noiseGain: 0.1, rainGain: 0.08, droneHz: 55, droneGain: 0.02, oneShots: ['drip', 'bird'] }),
  archiveRoom: Object.freeze({ noiseHz: 210, noiseQ: 0.7, noiseGain: 0.07, rainGain: 0, droneHz: 55, droneGain: 0.006, oneShots: ['drip'], rainSuppressed: true }),
});

const WEATHER_MIX = Object.freeze({
  clear: Object.freeze({ rain: 0.04, noise: 0.86, wind: 0.72 }),
  dry: Object.freeze({ rain: 0.04, noise: 0.86, wind: 0.72 }),
  drizzle: Object.freeze({ rain: 0.36, noise: 0.92, wind: 0.84 }),
  rain: Object.freeze({ rain: 1, noise: 1, wind: 0.94 }),
  downpour: Object.freeze({ rain: 1.42, noise: 1.08, wind: 1.08 }),
  storm: Object.freeze({ rain: 1.68, noise: 1.15, wind: 1.22 }),
});

const DEFAULT_CAPTIONS = Object.freeze({
  water: Object.freeze({ text: 'Water moves through the channel.', speaker: 'Environment', direction: null }),
  cup: Object.freeze({ text: 'The clay cup scrapes once.', speaker: 'Environment', direction: null }),
  strike: Object.freeze({ text: 'A clear ring answers from the seam.', speaker: 'Environment', direction: null }),
  bell: Object.freeze({ text: 'A bell rings beyond the wall.', speaker: 'Environment', direction: 'left' }),
  flag: Object.freeze({ text: 'Cloth catches the wind.', speaker: 'Environment', direction: null }),
  save: Object.freeze({ text: 'A ticket is stamped.', speaker: 'Interface', direction: null }),
  pipe: Object.freeze({ text: 'A hollow pipe knocks.', speaker: 'Environment', direction: null }),
  laugh: Object.freeze({ text: 'A soft two-note laugh sounds beyond the door.', speaker: 'Beyond the door', direction: 'right' }),
  kettle: Object.freeze({ text: 'The kettle begins to sing.', speaker: 'Environment', direction: null }),
  bird: Object.freeze({ text: 'Small wings lift beyond the roof.', speaker: 'Environment', direction: 'above' }),
  message: Object.freeze({ text: 'A brass message arrives.', speaker: 'Environment', direction: null }),
  warning: Object.freeze({ text: 'Pressure vanes turn.', speaker: 'Environment', direction: null }),
  wave: Object.freeze({ text: 'Water washes across the stones.', speaker: 'Environment', direction: null }),
  splash: Object.freeze({ text: 'Water splashes.', speaker: 'Environment', direction: null }),
});

const THROTTLE_SECONDS = Object.freeze({
  step: 0.085,
  water: 0.11,
  click: 0.025,
  warning: 0.2,
  bird: 0.18,
  splash: 0.12,
});

const MAX_VOICES = 36;

function clamp(value, lo, hi) {
  return Math.max(lo, Math.min(hi, value));
}

function nowOf(context) {
  return context && Number.isFinite(context.currentTime) ? context.currentTime : 0;
}

function safeDisconnect(node) {
  try {
    node?.disconnect?.();
  } catch {
    // A node can already be detached after context teardown.
  }
}

function safeStop(node, when = 0) {
  try {
    node?.stop?.(when);
  } catch {
    // Stopping an already stopped source is harmless.
  }
}

export class AudioEngine {
  static isSupported() {
    return typeof globalThis !== 'undefined'
      && Boolean(globalThis.AudioContext || globalThis.webkitAudioContext);
  }

  constructor(options = {}) {
    this.seed = Number(options.seed ?? 612) >>> 0;
    this._providedContext = options.audioContext ?? null;
    this.context = null;
    this._ownsContext = false;
    this._unlocked = false;
    this._graphReady = false;
    this._disposed = false;
    this._unlockPromise = null;
    this._scene = 'station';
    this._sceneOptions = {};
    this._weather = 'rain';
    this._timeFraction = 0.68;
    this._volumes = { ...DEFAULT_VOLUMES };
    if (options.volumes) this.setVolumes(options.volumes, false);
    this._duckTarget = 1;
    this._schedulerIntervalMs = clamp(Number(options.schedulerIntervalMs ?? 90), 30, 1000);
    this._lookahead = clamp(Number(options.lookahead ?? 0.58), 0.12, 2);
    this._schedulerId = null;
    this._activeVoices = new Set();
    this._scoreVoices = new Set();
    this._lastSfxAt = new Map();
    this._caption = null;
    this._captionUntil = 0;
    this._motif = null;
    this._scoreQueue = [];
    this._nextPhraseAt = 0;
    this._phraseCycle = 0;
    this._randomState = this.seed || 0x6d2b79f5;
    this._nextAmbientAt = 0;
    this._ambientCycle = 0;
    this._ambientNodes = [];
    this._buses = null;

    if (this._providedContext) {
      this.context = this._providedContext;
      this._ownsContext = false;
    }
  }

  async unlock() {
    if (this._disposed) return false;
    if (this._unlocked && this.context?.state === 'running') return true;
    if (this._unlockPromise) return this._unlockPromise;
    this._unlockPromise = (async () => {
      try {
        if (!this.context) {
          const Context = globalThis.AudioContext ?? globalThis.webkitAudioContext;
          if (!Context) return false;
          this.context = new Context({ latencyHint: 'interactive' });
          this._ownsContext = true;
        }
        if (!this._graphReady) this._setupGraph();
        if (this.context.state === 'suspended') await this.context.resume();
        this._unlocked = this.context.state === 'running';
        if (!this._unlocked) return false;
        this._createAmbience();
        this._applyAmbience(true);
        this._startScheduler();
        if (this._motif) {
          this._scoreQueue = [];
          this._nextPhraseAt = nowOf(this.context) + 0.08;
        }
        return true;
      } catch {
        this._unlocked = false;
        return false;
      } finally {
        this._unlockPromise = null;
      }
    })();
    return this._unlockPromise;
  }

  _setupGraph() {
    const context = this.context;
    const master = context.createGain();
    master.gain.value = this._volumes.master;
    const duck = context.createGain();
    duck.gain.value = this._duckTarget;
    const trim = context.createGain();
    trim.gain.value = OUTPUT_TRIM;
    const limiter = context.createDynamicsCompressor();
    limiter.threshold.value = -10;
    limiter.knee.value = 14;
    limiter.ratio.value = 5;
    limiter.attack.value = 0.004;
    limiter.release.value = 0.2;
    master.connect(duck);
    duck.connect(trim);
    trim.connect(limiter);
    limiter.connect(context.destination);

    const makeBus = (amount) => {
      const bus = context.createGain();
      bus.gain.value = amount;
      bus.connect(master);
      return bus;
    };
    const music = makeBus(this._volumes.music);
    const effects = makeBus(this._volumes.effects);
    const ambience = makeBus(this._volumes.ambience);
    const voice = makeBus(this._volumes.voice);

    // A modest generated room tail lets sparse notes breathe without washing out
    // the intentionally close, miniature sound.
    let reverbInput = null;
    if (typeof context.createConvolver === 'function' && typeof context.createBuffer === 'function') {
      const convolver = context.createConvolver();
      convolver.buffer = this._makeImpulse(1.65, 0x51f15e);
      const returnGain = context.createGain();
      returnGain.gain.value = 0.16;
      reverbInput = context.createGain();
      reverbInput.gain.value = 1;
      reverbInput.connect(convolver);
      convolver.connect(returnGain);
      returnGain.connect(master);
      music.connect(reverbInput);
      voice.connect(reverbInput);
    }

    this._buses = { master, duck, trim, limiter, music, effects, ambience, voice, reverbInput };
    this._graphReady = true;
  }

  _makeImpulse(seconds, seed) {
    const context = this.context;
    const frames = Math.max(1, Math.floor(context.sampleRate * seconds));
    const buffer = context.createBuffer(2, frames, context.sampleRate);
    let state = seed >>> 0;
    for (let channel = 0; channel < 2; channel += 1) {
      const data = buffer.getChannelData(channel);
      for (let i = 0; i < frames; i += 1) {
        state ^= state << 13;
        state ^= state >>> 17;
        state ^= state << 5;
        const envelope = (1 - i / frames) ** 2.6;
        data[i] = (((state >>> 0) / 0xffffffff) * 2 - 1) * envelope * 0.62;
      }
    }
    return buffer;
  }

  _makeNoiseBuffer(seconds, seed, stereo = true) {
    const context = this.context;
    const frames = Math.max(1, Math.floor(context.sampleRate * seconds));
    const buffer = context.createBuffer(stereo ? 2 : 1, frames, context.sampleRate);
    let state = (seed >>> 0) || 0x6d2b79f5;
    let slow = 0;
    for (let channel = 0; channel < buffer.numberOfChannels; channel += 1) {
      const data = buffer.getChannelData(channel);
      for (let i = 0; i < frames; i += 1) {
        state ^= state << 13;
        state ^= state >>> 17;
        state ^= state << 5;
        const white = ((state >>> 0) / 0xffffffff) * 2 - 1;
        slow = slow * 0.985 + white * 0.015;
        data[i] = stereo ? clamp(white * 0.72 + slow * 2.2, -1, 1) : white;
      }
    }
    return buffer;
  }

  _createAmbience() {
    if (!this.context || !this._buses || this._ambientNodes.length) return;
    const context = this.context;

    const noise = context.createBufferSource();
    noise.buffer = this._makeNoiseBuffer(2.7, this.seed ^ 0x1b873593, true);
    noise.loop = true;
    const noiseFilter = context.createBiquadFilter();
    noiseFilter.type = 'lowpass';
    noiseFilter.frequency.value = 900;
    noiseFilter.Q.value = 0.65;
    const noiseGain = context.createGain();
    noiseGain.gain.value = 0.0001;
    noise.connect(noiseFilter);
    noiseFilter.connect(noiseGain);
    noiseGain.connect(this._buses.ambience);

    const rain = context.createBufferSource();
    rain.buffer = this._makeNoiseBuffer(2.1, this.seed ^ 0xcc9e2d51, true);
    rain.loop = true;
    const rainHigh = context.createBiquadFilter();
    rainHigh.type = 'highpass';
    rainHigh.frequency.value = 1500;
    const rainLow = context.createBiquadFilter();
    rainLow.type = 'lowpass';
    rainLow.frequency.value = 7200;
    const rainGain = context.createGain();
    rainGain.gain.value = 0.0001;
    rain.connect(rainHigh);
    rainHigh.connect(rainLow);
    rainLow.connect(rainGain);
    rainGain.connect(this._buses.ambience);

    const droneA = context.createOscillator();
    droneA.type = 'sine';
    droneA.frequency.value = 55;
    const droneB = context.createOscillator();
    droneB.type = 'triangle';
    droneB.frequency.value = 82.5;
    const droneFilter = context.createBiquadFilter();
    droneFilter.type = 'lowpass';
    droneFilter.frequency.value = 260;
    droneFilter.Q.value = 0.8;
    const droneGain = context.createGain();
    droneGain.gain.value = 0.0001;
    const droneBraid = context.createGain();
    droneBraid.gain.value = 0.18;
    droneA.connect(droneFilter);
    droneB.connect(droneBraid);
    droneBraid.connect(droneFilter);
    droneFilter.connect(droneGain);
    droneGain.connect(this._buses.ambience);

    // Slow breathing modulation, not a rhythmic arpeggio.
    const lfo = context.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.value = 0.085;
    const lfoDepth = context.createGain();
    lfoDepth.gain.value = 0.018;
    lfo.connect(lfoDepth);
    lfoDepth.connect(noiseGain.gain);

    const startAt = nowOf(context);
    noise.start(startAt);
    rain.start(startAt);
    droneA.start(startAt);
    droneB.start(startAt);
    lfo.start(startAt);

    this._ambientNodes = [
      noise, rain, droneA, droneB, lfo, lfoDepth,
      noiseFilter, rainHigh, rainLow, droneFilter, droneBraid,
      noiseGain, rainGain, droneGain,
    ];
    this._ambient = {
      noiseFilter, noiseGain, rainHigh, rainLow, rainGain, droneA, droneB, droneGain,
    };
  }

  _weatherMix() {
    if (typeof this._weather === 'number' && Number.isFinite(this._weather)) {
      const rain = clamp(this._weather, 0, 1.8);
      return { rain, noise: 0.86 + rain * 0.16, wind: 0.72 + rain * 0.28 };
    }
    const key = String(this._weather ?? 'rain').toLowerCase();
    return WEATHER_MIX[key] ?? WEATHER_MIX.rain;
  }

  _applyAmbience(immediate = false) {
    if (!this._graphReady || !this._ambient || !this.context) return;
    const now = nowOf(this.context);
    const mix = SCENE_MIX[this._scene] ?? SCENE_MIX.station;
    const weather = this._weatherMix();
    const timeFactor = 0.84 + clamp(this._timeFraction, 0, 1) * 0.28;
    const suppressed = Boolean(mix.rainSuppressed);
    const noiseGainTarget = mix.noiseGain * (suppressed ? 1 : weather.noise * timeFactor);
    const rainGainTarget = suppressed ? 0.0001 : Math.max(0.0001, mix.rainGain * weather.rain);
    const droneGainTarget = Math.max(0.0001, mix.droneGain * (suppressed ? 0.65 : (0.85 + weather.wind * 0.18)));
    const noiseHz = mix.noiseHz * (suppressed ? 1 : (0.86 + this._timeFraction * 0.28));
    const droneHz = mix.droneHz;
    const smooth = immediate ? 0.025 : 0.9;
    const set = (param, value, constant = smooth) => {
      if (typeof param?.cancelAndHoldAtTime === 'function') param.cancelAndHoldAtTime(now);
      param?.setTargetAtTime?.(Math.max(0.0001, value), now, constant);
    };
    set(this._ambient.noiseGain.gain, noiseGainTarget);
    set(this._ambient.rainGain.gain, rainGainTarget);
    set(this._ambient.droneGain.gain, droneGainTarget);
    set(this._ambient.noiseFilter.frequency, noiseHz);
    set(this._ambient.droneA.frequency, droneHz);
    set(this._ambient.droneB.frequency, droneHz * 1.5);
    set(this._ambient.rainLow.frequency, suppressed ? 1000 : 6200 + weather.wind * 900);
    this._nextAmbientAt = now + 4.2 + this._random() * 4.5;
  }

  setScene(scene, options = {}) {
    this._scene = SCENE_MIX[scene] ? scene : 'station';
    this._sceneOptions = { ...(options ?? {}) };
    if (this._graphReady) this._applyAmbience(false);
    return this;
  }

  setWeather(weather) {
    this._weather = typeof weather === 'number' ? clamp(weather, 0, 1.8) : weather;
    if (this._graphReady) this._applyAmbience(false);
    return this;
  }

  setTimeFraction(fraction) {
    this._timeFraction = clamp(Number(fraction) || 0, 0, 1);
    if (this._graphReady) this._applyAmbience(false);
    return this;
  }

  setVolumes(volumes = {}, apply = true) {
    for (const key of Object.keys(DEFAULT_VOLUMES)) {
      if (volumes[key] === undefined) continue;
      const value = Number(volumes[key]);
      if (Number.isFinite(value)) this._volumes[key] = clamp(value, 0, 1.5);
    }
    if (apply) this._applyVolumes();
    return this;
  }

  _rampDuck(level, seconds) {
    const target = Math.max(0.0001, clamp(Number(level), 0.02, 1));
    this._duckTarget = target;
    const param = this._buses?.duck?.gain;
    if (!param || !this.context || this._disposed) return this;
    const now = nowOf(this.context);
    const duration = Math.max(0.02, Number(seconds) || DUCK_RAMP);
    try {
      if (typeof param.cancelAndHoldAtTime === 'function') {
        param.cancelAndHoldAtTime(now);
      } else {
        param.cancelScheduledValues?.(now);
        param.setValueAtTime?.(Math.max(0.0001, Number(param.value) || target), now);
      }
      param.linearRampToValueAtTime?.(target, now + duration);
    } catch {
      try { param.value = target; } catch { /* a closed context ignores it */ }
    }
    return this;
  }

  // Quiet the whole mix while a pause menu, journal or dialogue is open.
  // Safe before unlock (the level is remembered for _setupGraph) and after
  // dispose (no-op). Repeated calls just re-aim the ramp; unduck() releases it.
  duck(level = DUCK_LEVEL, rampSeconds = DUCK_RAMP) {
    const value = Number(level);
    return this._rampDuck(Number.isFinite(value) ? value : DUCK_LEVEL, rampSeconds);
  }

  unduck(rampSeconds = UNDUCK_RAMP) {
    return this._rampDuck(1, rampSeconds);
  }

  get duckLevel() {
    return this._duckTarget;
  }

  _applyVolumes() {
    if (!this._buses || !this.context) return;
    const now = nowOf(this.context);
    const set = (node, value) => node?.gain?.setTargetAtTime?.(Math.max(0.0001, value), now, 0.04);
    set(this._buses.master, this._volumes.master);
    set(this._buses.music, this._volumes.music);
    set(this._buses.effects, this._volumes.effects);
    set(this._buses.ambience, this._volumes.ambience);
    set(this._buses.voice, this._volumes.voice);
  }

  startScore(motif) {
    if (!MOTIFS[motif]) throw new Error(`Unknown motif: ${motif}`);
    this._motif = motif;
    this._scoreQueue = [];
    this._phraseCycle = 0;
    this._stopScoreVoices();
    if (this._unlocked && this.context) {
      this._nextPhraseAt = nowOf(this.context) + 0.08;
      this._startScheduler();
    }
    return this;
  }

  stopScore() {
    this._motif = null;
    this._scoreQueue = [];
    this._stopScoreVoices();
    return this;
  }

  _random() {
    this._randomState = (Math.imul(this._randomState, 1664525) + 1013904223) >>> 0;
    return this._randomState / 0xffffffff;
  }

  _startScheduler() {
    if (this._schedulerId !== null || this._disposed || !this.context) return;
    this._schedulerId = setInterval(() => this._tick(), this._schedulerIntervalMs);
    this._tick();
  }

  _tick() {
    if (this._disposed || !this.context || this.context.state !== 'running') return;
    const context = this.context;
    const now = nowOf(context);
    if (this._caption && now >= this._captionUntil) this._caption = null;
    if (now >= this._nextAmbientAt) this._scheduleAmbientPunctuation(now);
    if (!this._motif) return;
    if (!this._scoreQueue.length && now >= this._nextPhraseAt - 0.02) {
      this._queueNextScorePhrase(Math.max(now + 0.05, this._nextPhraseAt));
    }
    while (this._scoreQueue.length && this._scoreQueue[0].absStart <= now + this._lookahead) {
      const event = this._scoreQueue.shift();
      if (event.absStart + event.duration > now - 0.05) this._scheduleScoreNote(event);
    }
  }

  _queueNextScorePhrase(at) {
    const motif = this._motif;
    const intervals = {
      watch: 27.5,
      house: 25.5,
      herd: 23.5,
      flower: 35,
      answer: 29,
      converge: 46,
    };
    const velocity = {
      watch: 0.35,
      house: 0.31,
      herd: 0.39,
      flower: 0.38,
      answer: 0.36,
      converge: 0.42,
    };
    const cycle = this._phraseCycle;
    const pan = motif === 'converge' ? 0 : (this._random() * 0.44 - 0.22);
    const transpose = (motif === 'herd' && cycle % 3 === 2) ? -2 : 0;
    const phrase = buildMotifPhrase(motif, at, {
      seed: this.seed + cycle * 97,
      velocity: velocity[motif] ?? 0.35,
      pan,
      transpose,
    });
    for (const note of phrase) {
      this._scoreQueue.push({
        ...note,
        absStart: note.start,
        start: note.start,
        end: note.end,
        startTime: note.start,
        endTime: note.end,
        seed: (this.seed + cycle * 7919 + note.ordinal * 131) >>> 0,
      });
    }
    this._scoreQueue.sort((a, b) => a.absStart - b.absStart || a.ordinal - b.ordinal);
    const rest = 0.8 + this._random() * 2.2;
    this._nextPhraseAt = at + (intervals[motif] ?? 28) + rest;
    this._phraseCycle += 1;
  }

  _scheduleScoreNote(event) {
    if (!this.context || !this._buses) return;
    const recipe = INSTRUMENT_RECIPES[event.instrument] ?? INSTRUMENT_RECIPES['muted-brass'];
    const duration = Math.max(0.06, event.duration);
    const peak = clamp(event.velocity * 0.14, 0.001, 0.2);
    const filterType = 'lowpass';
    const filterFreq = event.instrument === 'felt-keys' ? 1250
      : event.instrument === 'bowed-string' ? 1800
        : event.instrument === 'reed-drum' ? 900
          : event.instrument === 'pedal' ? 320 : 2600;
    const partials = recipe.partials.length ? recipe.partials : [1];
    const primaryNodes = [];
    partials.forEach((ratio, index) => {
      const type = event.instrument === 'bowed-string' ? 'sawtooth'
        : event.instrument === 'felt-keys' ? 'triangle'
          : event.instrument === 'reed-drum' ? 'triangle'
            : 'sine';
      const voice = this._scheduleOsc({
        start: event.absStart,
        dur: duration,
        freq: event.frequency * ratio,
        type,
        gain: peak * (index === 0 ? 1 : 0.24),
        attack: Math.min(recipe.attack, duration * 0.45),
        release: Math.min(0.46, duration * 0.34),
        detune: recipe.detuneCents[index] ?? 0,
        filterType,
        filterFreq,
        pan: event.pan,
        bus: 'music',
        scoreVoice: true,
      });
      if (voice) primaryNodes.push(voice);
    });
    if (event.instrument === 'reed-drum') {
      this._scheduleNoise({
        start: event.absStart,
        dur: Math.min(0.12, duration),
        gain: peak * 0.34,
        filterType: 'bandpass',
        filterFreq: 430,
        q: 3,
        pan: event.pan,
        bus: 'music',
        scoreVoice: true,
        seed: event.seed ^ 0x45,
      });
    }
    return primaryNodes[0] ?? null;
  }

  _stopScoreVoices() {
    for (const entry of [...this._scoreVoices]) this._stopEntry(entry);
    this._scoreVoices.clear();
  }

  _scheduleAmbientPunctuation(now) {
    const mix = SCENE_MIX[this._scene] ?? SCENE_MIX.station;
    const list = mix.oneShots;
    if (!list.length) {
      this._nextAmbientAt = now + 12;
      return;
    }
    const choice = list[this._ambientCycle % list.length];
    const pan = this._random() * 1.1 - 0.55;
    const intensity = 0.13 + this._random() * 0.16;
    this._ambientCycle += 1;
    const name = choice === 'chain' ? 'pick'
      : choice === 'drip' ? 'water'
        : choice === 'organ' ? 'flag'
          : choice === 'pressure' ? 'warning'
            : choice === 'echo' ? 'chime'
              : choice === 'ice' ? 'strike'
                : choice;
    this._playSfx(name, {
      intensity,
      pan,
      caption: false,
      bypassThrottle: true,
      bus: 'ambience',
      ambient: true,
    });
    this._nextAmbientAt = now + 6.5 + this._random() * 9.5;
  }

  sfx(name, options = {}) {
    return this._playSfx(name, options);
  }

  _playSfx(name, options = {}) {
    const key = String(name ?? '').toLowerCase();
    const captionOption = options.caption;
    const defaultCaption = DEFAULT_CAPTIONS[key] ?? null;
    if (captionOption !== false && captionOption !== null && captionOption !== undefined) {
      this._setCaption({
        ...(defaultCaption ?? {}),
        ...(typeof captionOption === 'string' ? { text: captionOption } : captionOption),
        ...(options.direction !== undefined ? { direction: options.direction } : {}),
        ...(options.speaker !== undefined ? { speaker: options.speaker } : {}),
      });
    } else if (captionOption !== false && defaultCaption && options.ambient !== true) {
      this._setCaption({
        ...defaultCaption,
        ...(options.direction !== undefined ? { direction: options.direction } : {}),
        ...(options.speaker !== undefined ? { speaker: options.speaker } : {}),
      });
    }
    if (!this._unlocked || !this.context || !this._buses || this.context.state !== 'running') {
      return false;
    }
    const context = this.context;
    const now = nowOf(context);
    const throttle = THROTTLE_SECONDS[key] ?? 0.02;
    if (!options.bypassThrottle && now - (this._lastSfxAt.get(key) ?? -100) < throttle) {
      return false;
    }
    this._lastSfxAt.set(key, now);
    this._pruneVoices(now);
    if (this._activeVoices.size >= MAX_VOICES) {
      const oldest = this._activeVoices.values().next().value;
      if (oldest) this._stopEntry(oldest);
    }
    this._synthesizeSfx(key, {
      start: now + 0.006,
      intensity: clamp(Number(options.intensity ?? 1), 0.02, 1.6),
      pan: clamp(Number(options.pan ?? 0), -1, 1),
      pitch: clamp(Number(options.pitch ?? 1) || 1, 0.45, 2.2),
      bus: options.bus ?? (key === 'laugh' ? 'voice' : 'effects'),
    });
    return true;
  }

  _setCaption(caption) {
    if (!caption || !caption.text) return;
    const at = nowOf(this.context);
    this._caption = {
      text: String(caption.text),
      speaker: caption.speaker ? String(caption.speaker) : null,
      direction: caption.direction ? String(caption.direction) : null,
      startedAt: at,
    };
    this._captionUntil = at + 4.4;
  }

  getCaption() {
    if (this._caption && this.context && nowOf(this.context) >= this._captionUntil) {
      this._caption = null;
    }
    return this._caption ? { ...this._caption } : null;
  }

  _pruneVoices(now) {
    for (const entry of [...this._activeVoices]) {
      if (entry.end <= now - 0.08) this._stopEntry(entry);
    }
  }

  _track(entry) {
    if (!entry) return entry;
    this._activeVoices.add(entry);
    if (entry.scoreVoice) this._scoreVoices.add(entry);
    const primary = entry.primary;
    if (primary) {
      primary.addEventListener?.('ended', () => {
        this._activeVoices.delete(entry);
        this._scoreVoices.delete(entry);
        entry.nodes.forEach(safeDisconnect);
      }, { once: true });
    }
    return entry;
  }

  _stopEntry(entry) {
    if (!entry) return;
    this._activeVoices.delete(entry);
    this._scoreVoices.delete(entry);
    entry.nodes.forEach((node) => {
      safeStop(node);
      safeDisconnect(node);
    });
  }

  _busFor(busName) {
    return this._buses?.[busName] ?? this._buses?.effects ?? null;
  }

  _scheduleOsc(config) {
    if (!this.context || !this._buses) return null;
    const context = this.context;
    const start = Math.max(nowOf(context), Number(config.start ?? nowOf(context)));
    const dur = Math.max(0.025, Number(config.dur ?? 0.15));
    const end = start + dur;
    const osc = context.createOscillator();
    osc.type = config.type ?? 'sine';
    osc.frequency.setValueAtTime(Math.max(12, Number(config.freq ?? 440)), start);
    if (config.freqEnd && Number.isFinite(config.freqEnd)) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(12, config.freqEnd), end);
    }
    if (config.detune) osc.detune.value = config.detune;

    const filter = context.createBiquadFilter();
    filter.type = config.filterType ?? 'lowpass';
    filter.frequency.value = Math.max(20, Number(config.filterFreq ?? 3200));
    filter.Q.value = Number(config.q ?? 0.7);
    const gain = context.createGain();
    const peak = Math.max(0.0002, Number(config.gain ?? 0.08));
    const attack = Math.min(Math.max(0.003, Number(config.attack ?? 0.01)), dur * 0.48);
    const release = Math.min(Math.max(0.01, Number(config.release ?? dur * 0.35)), Math.max(0.01, dur - attack));
    const sustained = Math.max(start + attack, end - release);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(peak, start + attack);
    gain.gain.setValueAtTime(peak, sustained);
    gain.gain.exponentialRampToValueAtTime(0.0001, end);

    osc.connect(filter);
    filter.connect(gain);
    const nodes = [osc, filter, gain];
    let tail = gain;
    if (typeof context.createStereoPanner === 'function' && Number(config.pan ?? 0) !== 0) {
      const panner = context.createStereoPanner();
      panner.pan.value = clamp(Number(config.pan ?? 0), -1, 1);
      tail.connect(panner);
      tail = panner;
      nodes.push(panner);
    }
    tail.connect(this._busFor(config.bus));
    osc.start(start);
    osc.stop(end + 0.025);
    const entry = this._track({
      primary: osc,
      nodes,
      end: end + 0.03,
      scoreVoice: Boolean(config.scoreVoice),
    });
    return entry;
  }

  _scheduleNoise(config) {
    if (!this.context || !this._buses) return null;
    const context = this.context;
    const start = Math.max(nowOf(context), Number(config.start ?? nowOf(context)));
    const dur = Math.max(0.025, Number(config.dur ?? 0.18));
    const end = start + dur;
    const source = context.createBufferSource();
    if (!this._sfxNoiseBuffer) {
      this._sfxNoiseBuffer = this._makeNoiseBuffer(1.4, this.seed ^ 0x9e3779b9, true);
    }
    source.buffer = this._sfxNoiseBuffer;
    source.loop = true;
    const offset = ((Number(config.seed ?? this.seed) >>> 0) % 1000) / 1000 * (source.buffer.duration - 0.05);
    const filter = context.createBiquadFilter();
    filter.type = config.filterType ?? 'bandpass';
    filter.frequency.setValueAtTime(Math.max(20, Number(config.filterFreq ?? 900)), start);
    if (config.filterFreqEnd && Number.isFinite(config.filterFreqEnd)) {
      filter.frequency.exponentialRampToValueAtTime(Math.max(20, config.filterFreqEnd), end);
    }
    filter.Q.value = Number(config.q ?? 0.8);
    const gain = context.createGain();
    const peak = Math.max(0.0002, Number(config.gain ?? 0.08));
    const attack = Math.min(Number(config.attack ?? 0.008), dur * 0.45);
    const release = Math.min(Number(config.release ?? dur * 0.55), dur - attack);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(peak, start + attack);
    gain.gain.setValueAtTime(peak, Math.max(start + attack, end - release));
    gain.gain.exponentialRampToValueAtTime(0.0001, end);
    source.connect(filter);
    filter.connect(gain);
    const nodes = [source, filter, gain];
    let tail = gain;
    if (typeof context.createStereoPanner === 'function' && Number(config.pan ?? 0) !== 0) {
      const panner = context.createStereoPanner();
      panner.pan.value = clamp(Number(config.pan ?? 0), -1, 1);
      tail.connect(panner);
      tail = panner;
      nodes.push(panner);
    }
    tail.connect(this._busFor(config.bus));
    source.start(start, Math.max(0, offset));
    source.stop(end + 0.025);
    return this._track({
      primary: source,
      nodes,
      end: end + 0.03,
      scoreVoice: Boolean(config.scoreVoice),
    });
  }

  _synthesizeSfx(name, opts) {
    const { start, intensity: i, pan, pitch: p, bus } = opts;
    const tone = (frequency, duration, gain, type = 'sine', extra = {}) => this._scheduleOsc({
      start: start + Number(extra.delay ?? 0),
      dur: duration,
      freq: frequency * p,
      freqEnd: extra.freqEnd ? extra.freqEnd * p : undefined,
      type,
      gain: gain * i,
      pan: clamp(pan + Number(extra.pan ?? 0), -1, 1),
      bus,
      attack: extra.attack ?? 0.008,
      release: extra.release ?? duration * 0.5,
      filterType: extra.filterType ?? 'lowpass',
      filterFreq: extra.filterFreq ?? 3600,
      q: extra.q ?? 0.8,
      detune: extra.detune ?? 0,
    });
    const noise = (duration, gain, extra = {}) => this._scheduleNoise({
      start: start + Number(extra.delay ?? 0),
      dur: duration,
      gain: gain * i,
      pan: clamp(pan + Number(extra.pan ?? 0), -1, 1),
      bus,
      filterType: extra.filterType ?? 'bandpass',
      filterFreq: (extra.filterFreq ?? 850) * (0.85 + p * 0.15),
      filterFreqEnd: extra.filterFreqEnd ? extra.filterFreqEnd * (0.85 + p * 0.15) : undefined,
      q: extra.q ?? 0.8,
      attack: extra.attack ?? 0.006,
      release: extra.release ?? duration * 0.55,
      seed: (this.seed + Math.floor(start * 1000) + name.length * 97) >>> 0,
    });

    switch (name) {
      case 'step':
        tone(86, 0.075, 0.045, 'sine', { freqEnd: 48 });
        noise(0.07, 0.035, { filterType: 'lowpass', filterFreq: 240 });
        break;
      case 'water':
        noise(0.46, 0.07, { filterType: 'bandpass', filterFreq: 620, filterFreqEnd: 1050, q: 1.1, release: 0.28 });
        tone(430, 0.18, 0.025, 'sine', { freqEnd: 610, attack: 0.03 });
        tone(760, 0.12, 0.014, 'sine', { freqEnd: 540, delay: 0.13 });
        break;
      case 'cup':
        tone(760, 0.17, 0.06, 'triangle', { freqEnd: 510, filterFreq: 1900 });
        noise(0.04, 0.025, { filterType: 'highpass', filterFreq: 1400 });
        break;
      case 'pick':
        tone(320, 0.13, 0.055, 'triangle', { freqEnd: 230, filterFreq: 1400 });
        noise(0.05, 0.022, { filterType: 'highpass', filterFreq: 1600 });
        break;
      case 'strike':
        tone(980, 0.42, 0.06, 'sine', { freqEnd: 810, release: 0.26 });
        tone(1960, 0.2, 0.021, 'sine', { freqEnd: 1620, release: 0.15 });
        noise(0.055, 0.028, { filterType: 'bandpass', filterFreq: 2400, q: 2 });
        break;
      case 'chime':
        tone(880, 0.68, 0.055, 'sine', { release: 0.44 });
        tone(1320, 0.56, 0.024, 'sine', { delay: 0.025, release: 0.36 });
        tone(1760, 0.42, 0.012, 'sine', { delay: 0.04, release: 0.28 });
        break;
      case 'bell':
        tone(294, 1.12, 0.065, 'sine', { attack: 0.012, release: 0.78 });
        tone(441, 0.9, 0.036, 'sine', { release: 0.62 });
        tone(588, 0.72, 0.022, 'sine', { delay: 0.015, release: 0.5 });
        break;
      case 'flag':
        noise(0.42, 0.068, { filterType: 'bandpass', filterFreq: 330, filterFreqEnd: 470, q: 0.55, attack: 0.05, release: 0.24 });
        tone(245, 0.26, 0.018, 'triangle', { freqEnd: 185, attack: 0.04 });
        break;
      case 'save':
        tone(610, 0.1, 0.05, 'triangle', { freqEnd: 660, filterFreq: 1500 });
        noise(0.035, 0.025, { filterType: 'highpass', filterFreq: 1300, delay: 0.07 });
        break;
      case 'click':
        noise(0.035, 0.035, { filterType: 'highpass', filterFreq: 1100, release: 0.018 });
        tone(540, 0.045, 0.022, 'square', { freqEnd: 260, filterFreq: 900 });
        break;
      case 'confirm':
        tone(523.25, 0.11, 0.045, 'sine', { release: 0.07 });
        tone(783.99, 0.17, 0.045, 'sine', { delay: 0.09, release: 0.11 });
        break;
      case 'cancel':
        tone(392, 0.17, 0.045, 'triangle', { freqEnd: 247, filterFreq: 1200, release: 0.11 });
        break;
      case 'harvest':
        tone(255, 0.19, 0.05, 'triangle', { freqEnd: 440, filterFreq: 1500 });
        noise(0.1, 0.035, { filterType: 'bandpass', filterFreq: 950, filterFreqEnd: 520, q: 1.2 });
        break;
      case 'plant':
        tone(150, 0.17, 0.045, 'sine', { freqEnd: 92, attack: 0.015 });
        noise(0.15, 0.05, { filterType: 'lowpass', filterFreq: 420, filterFreqEnd: 180 });
        break;
      case 'door':
        noise(0.3, 0.065, { filterType: 'lowpass', filterFreq: 230, filterFreqEnd: 125, q: 0.7 });
        tone(96, 0.32, 0.04, 'triangle', { freqEnd: 68, filterFreq: 500 });
        break;
      case 'wave':
        noise(0.82, 0.075, { filterType: 'lowpass', filterFreq: 540, filterFreqEnd: 250, q: 0.6, attack: 0.18, release: 0.42 });
        tone(182, 0.6, 0.023, 'sine', { freqEnd: 120, attack: 0.18, release: 0.38 });
        break;
      case 'pipe':
        tone(142, 0.25, 0.065, 'triangle', { freqEnd: 128, filterFreq: 850, release: 0.16 });
        tone(284, 0.2, 0.024, 'sine', { freqEnd: 260, release: 0.12 });
        tone(136, 0.22, 0.045, 'triangle', { delay: 0.095, freqEnd: 122, release: 0.14 });
        break;
      case 'laugh':
        tone(392, 0.15, 0.052, 'sine', { freqEnd: 330, attack: 0.035, release: 0.1, filterFreq: 1800 });
        tone(349, 0.25, 0.048, 'sine', { delay: 0.19, freqEnd: 294, attack: 0.04, release: 0.17, filterFreq: 1700 });
        tone(698, 0.12, 0.008, 'sine', { delay: 0.195, freqEnd: 588, filterFreq: 1500 });
        break;
      case 'kettle':
        tone(680, 1.3, 0.034, 'sine', { freqEnd: 890, attack: 0.28, release: 0.55, filterFreq: 2200 });
        tone(1360, 0.9, 0.01, 'sine', { delay: 0.14, freqEnd: 1770, attack: 0.3, release: 0.45 });
        noise(1.0, 0.025, { filterType: 'bandpass', filterFreq: 2100, q: 5, attack: 0.35, release: 0.45, delay: 0.2 });
        break;
      case 'splash':
        noise(0.38, 0.075, { filterType: 'bandpass', filterFreq: 1050, filterFreqEnd: 380, q: 0.8, release: 0.25 });
        tone(255, 0.25, 0.04, 'sine', { freqEnd: 118, release: 0.18 });
        break;
      case 'bird':
        tone(1480, 0.075, 0.04, 'sine', { freqEnd: 2050, attack: 0.012, release: 0.045 });
        tone(1880, 0.09, 0.035, 'sine', { delay: 0.125, freqEnd: 1320, attack: 0.01, release: 0.06 });
        tone(1640, 0.07, 0.03, 'sine', { delay: 0.27, freqEnd: 2250, release: 0.04 });
        break;
      case 'message':
        tone(520, 0.16, 0.045, 'triangle', { freqEnd: 620, filterFreq: 1400 });
        tone(660, 0.2, 0.035, 'triangle', { delay: 0.12, freqEnd: 720, filterFreq: 1400 });
        break;
      case 'warning':
        tone(190, 0.14, 0.04, 'square', { filterFreq: 680, release: 0.08 });
        tone(242, 0.14, 0.038, 'square', { delay: 0.16, filterFreq: 720, release: 0.08 });
        noise(0.38, 0.025, { filterType: 'bandpass', filterFreq: 300, q: 2, delay: 0.02, release: 0.22 });
        break;
      case 'fail':
        tone(228, 0.3, 0.045, 'sine', { freqEnd: 128, filterFreq: 950, release: 0.21 });
        noise(0.18, 0.025, { filterType: 'lowpass', filterFreq: 300 });
        break;
      default:
        tone(330, 0.14, 0.035, 'triangle', { freqEnd: 280, filterFreq: 1600 });
        noise(0.1, 0.025, { filterType: 'bandpass', filterFreq: 700 });
    }
  }

  async suspend() {
    if (!this.context) return false;
    try {
      if (this.context.state === 'running') await this.context.suspend();
      return this.context.state === 'suspended';
    } catch {
      return false;
    }
  }

  async resume() {
    if (!this.context || this._disposed) return false;
    try {
      if (this.context.state === 'suspended') await this.context.resume();
      this._unlocked = this.context.state === 'running';
      return this._unlocked;
    } catch {
      return false;
    }
  }

  dispose() {
    if (this._disposed) return Promise.resolve();
    this._disposed = true;
    if (this._schedulerId !== null) {
      clearInterval(this._schedulerId);
      this._schedulerId = null;
    }
    for (const entry of [...this._activeVoices]) this._stopEntry(entry);
    this._activeVoices.clear();
    this._scoreVoices.clear();
    for (const node of this._ambientNodes) {
      safeStop(node);
      safeDisconnect(node);
    }
    this._ambientNodes = [];
    this._ambient = null;
    if (this._buses) {
      Object.values(this._buses).forEach((node) => safeDisconnect(node));
      this._buses = null;
    }
    const context = this.context;
    this.context = null;
    this._graphReady = false;
    this._unlocked = false;
    if (context && this._ownsContext && typeof context.close === 'function') {
      return context.close().catch(() => {});
    }
    return Promise.resolve();
  }
}

export { SCENE_MIX as AUDIO_SCENE_MIX, WEATHER_MIX as AUDIO_WEATHER_MIX, DEFAULT_CAPTIONS };

export default AudioEngine;

