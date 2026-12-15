// ARCANE REALMS — Procedural Web Audio system (music, ambience, SFX)
// No external assets. Everything is synthesized with the Web Audio API.

const musicBus = 'music';

const midiToHz = (m) => 440 * Math.pow(2, (m - 69) / 12);

const REGION_MUSIC = {
  aetheria: {
    root: 57, scale: [0, 2, 3, 5, 7, 9, 10], name: 'dorian', bpm: 68,
    prog: [0, 3, 4, 0], pad: 'triangle', lead: 'flute', arp: 0.55, perc: 'light', bright: 1500,
  },
  forest: {
    root: 52, scale: [0, 2, 4, 6, 7, 9, 11], name: 'lydian', bpm: 60,
    prog: [0, 1, 4, 3], pad: 'sine', lead: 'flute', arp: 0.7, perc: 'none', bright: 1250, airy: true,
  },
  drakmor: {
    root: 45, scale: [0, 2, 3, 5, 7, 8, 10], name: 'minor', bpm: 62,
    prog: [0, 5, 2, 6], pad: 'sawtooth', lead: 'flute', arp: 0.35, perc: 'heavy', bright: 900, low: true,
  },
  solarys: {
    root: 50, scale: [0, 1, 4, 5, 7, 8, 10], name: 'hijaz', bpm: 70,
    prog: [0, 3, 1, 4], pad: 'triangle', lead: 'pluck', arp: 0.8, perc: 'frame', bright: 1700,
  },
  cursed: {
    root: 43, scale: [0, 1, 3, 4, 6, 8, 10], name: 'dark', bpm: 58,
    prog: [0, 1, 4, 0], pad: 'sawtooth', lead: 'choir', arp: 0.3, perc: 'none', bright: 700, tense: true,
  },
  azur: {
    root: 60, scale: [0, 2, 4, 7, 9], name: 'pentatonic', bpm: 72,
    prog: [0, 1, 3, 4], pad: 'sine', lead: 'flute', arp: 0.85, perc: 'light', bright: 2100, airy: true,
  },
  astral: {
    root: 64, scale: [0, 2, 4, 6, 8, 10], name: 'whole-tone', bpm: 64,
    prog: [0, 2, 4, 1], pad: 'sine', lead: 'choir', arp: 0.9, perc: 'none', bright: 2400, airy: true,
  },
  title: {
    root: 57, scale: [0, 2, 4, 5, 7, 9, 11], name: 'heroic', bpm: 66,
    prog: [0, 4, 5, 3], pad: 'triangle', lead: 'flute', arp: 0.6, perc: 'light', bright: 1800,
  },
};

const WEATHER_CFG = {
  clear: { gain: 0, type: 'lowpass', freq: 400, q: 0.5 },
  rain: { gain: 0.055, type: 'bandpass', freq: 2200, q: 0.5 },
  storm: { gain: 0.105, type: 'bandpass', freq: 1500, q: 0.4 },
  snow: { gain: 0.028, type: 'lowpass', freq: 520, q: 0.3 },
  sand: { gain: 0.05, type: 'bandpass', freq: 900, q: 0.7 },
  embers: { gain: 0.036, type: 'lowpass', freq: 380, q: 0.6 },
};

export class AudioSystem {
  constructor() {
    this.ctx = null;
    this.unlocked = false;
    this.available = true;
    this.volumes = { master: 0.8, music: 0.6, sfx: 0.8 };
    this.region = 'title';
    this.mode = 'menu';
    this.weather = 'clear';
    this.musicEnabled = true;
    this.nextBarTime = 0;
    this.barIndex = 0;
    this._lastSfx = new Map();
    this._weather = null;
  }

  // ---------------------------------------------------------------- unlock
  unlock() {
    try {
      if (this.unlocked) {
        if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
        return;
      }
      if (typeof window === 'undefined') return;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) { this.available = false; this.unlocked = true; return; }
      const ctx = new AC();
      this.ctx = ctx;
      this.available = true;
      this.unlocked = true;

      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -16;
      comp.knee.value = 20;
      comp.ratio.value = 6;
      comp.attack.value = 0.004;
      comp.release.value = 0.25;

      this.master = ctx.createGain();
      this.master.gain.value = this.volumes.master;
      this.master.connect(comp);
      comp.connect(ctx.destination);

      this.musicGain = ctx.createGain();
      this.musicGain.gain.value = this.volumes.music;
      this.musicGain.connect(this.master);

      this.sfxGain = ctx.createGain();
      this.sfxGain.gain.value = this.volumes.sfx;
      this.sfxGain.connect(this.master);

      // generated impulse-response reverb
      this.reverb = ctx.createConvolver();
      this.reverb.buffer = this._makeImpulse(2.8, 2.4);
      const revOut = ctx.createGain();
      revOut.gain.value = 0.42;
      this.reverb.connect(revOut);
      revOut.connect(this.musicGain);

      this._noiseBuf = this._makeNoise(2.2);
      this._setupWeather();
      this.nextBarTime = ctx.currentTime + 0.15;
      this.barIndex = 0;
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    } catch (e) {
      this.ctx = null;
      this.available = false;
      this.unlocked = true;
    }
  }

  _makeNoise(seconds) {
    const ctx = this.ctx;
    const len = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return buf;
  }

  _makeImpulse(seconds, decay) {
    const ctx = this.ctx;
    const len = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) {
        const t = i / len;
        d[i] = (Math.random() * 2 - 1) * Math.pow(1 - t, decay);
      }
    }
    return buf;
  }

  _setupWeather() {
    if (!this.ctx || !this._noiseBuf) return;
    try {
      const ctx = this.ctx;
      const src = ctx.createBufferSource();
      src.buffer = this._noiseBuf;
      src.loop = true;
      const filt = ctx.createBiquadFilter();
      filt.type = 'bandpass';
      filt.frequency.value = 1500;
      filt.Q.value = 0.5;
      const g = ctx.createGain();
      g.gain.value = 0;
      src.connect(filt);
      filt.connect(g);
      g.connect(this.sfxGain);
      src.start(0);
      this._weather = { src, filt, g };
      this.setWeather(this.weather);
    } catch (e) { this._weather = null; }
  }

  // --------------------------------------------------------------- volumes
  setVolumes(v = {}) {
    if (typeof v.master === 'number') this.volumes.master = this._clamp01(v.master);
    if (typeof v.music === 'number') this.volumes.music = this._clamp01(v.music);
    if (typeof v.sfx === 'number') this.volumes.sfx = this._clamp01(v.sfx);
    if (!this.ctx) return;
    try {
      const t = this.ctx.currentTime;
      this.master.gain.setTargetAtTime(this.volumes.master, t, 0.04);
      this.sfxGain.gain.setTargetAtTime(this.volumes.sfx, t, 0.04);
      if (this.musicEnabled) this.musicGain.gain.setTargetAtTime(this.volumes.music, t, 0.06);
    } catch (e) { /* ignore */ }
  }

  _clamp01(x) { return Math.max(0, Math.min(1, Number(x) || 0)); }

  // ----------------------------------------------------------------- scene
  setScene(regionId, mode) {
    if (regionId && REGION_MUSIC[regionId]) this.region = regionId;
    else if (regionId) this.region = 'title';
    if (typeof mode === 'string') this.mode = mode;
    if (!this.ctx) return;
    try {
      const t = this.ctx.currentTime;
      if (!this.musicEnabled) {
        this.musicEnabled = true;
        this.musicGain.gain.cancelScheduledValues(t);
        this.musicGain.gain.setTargetAtTime(this.volumes.music, t, 0.25);
        this.nextBarTime = t + 0.12;
      }
      if (!isFinite(this.nextBarTime) || this.nextBarTime < t - 0.5) this.nextBarTime = t + 0.1;
    } catch (e) { /* ignore */ }
  }

  stopMusic() {
    if (!this.ctx) { this.musicEnabled = false; return; }
    try {
      const t = this.ctx.currentTime;
      this.musicEnabled = false;
      this.nextBarTime = Infinity;
      this.musicGain.gain.cancelScheduledValues(t);
      this.musicGain.gain.setTargetAtTime(0.0001, t, 0.18);
    } catch (e) { /* ignore */ }
  }

  setWeather(weather) {
    if (!WEATHER_CFG[weather]) weather = 'clear';
    this.weather = weather;
    if (!this._weather || !this.ctx) return;
    try {
      const cfg = WEATHER_CFG[weather];
      const t = this.ctx.currentTime;
      this._weather.filt.type = cfg.type;
      this._weather.filt.frequency.setTargetAtTime(cfg.freq, t, 0.4);
      this._weather.filt.Q.setTargetAtTime(cfg.q, t, 0.4);
      this._weather.g.gain.setTargetAtTime(cfg.gain, t, 0.6);
    } catch (e) { /* ignore */ }
  }

  // ----------------------------------------------------------- transport/update
  update(dt) {
    if (!this.ctx || this.ctx.state !== 'running' || !this.musicEnabled) return;
    try {
      const now = this.ctx.currentTime;
      if (!isFinite(this.nextBarTime) || this.nextBarTime < now - 0.8) {
        this.nextBarTime = now + 0.1;
      }
      let guard = 0;
      while (this.nextBarTime < now + 0.35 && guard++ < 8) {
        const dur = this._scheduleBar(this.nextBarTime);
        this.nextBarTime += dur;
      }
    } catch (e) { /* never let audio kill the loop */ }
  }

  _scheduleBar(time) {
    const cfg = REGION_MUSIC[this.region] || REGION_MUSIC.title;
    const mode = this.mode;
    let bpm = cfg.bpm;
    if (mode === 'combat') bpm *= 1.15;
    else if (mode === 'boss') bpm *= 1.24;
    else if (mode === 'menu') bpm *= 0.95;
    const beat = 60 / bpm;
    const barDur = beat * 4;
    const bar = this.barIndex++;
    const progIdx = bar % cfg.prog.length;
    const chordDeg = cfg.prog[progIdx];
    const chord = [0, 2, 4].map((o) => this._degToMidi(cfg, chordDeg + o));
    const rootNote = this._degToMidi(cfg, chordDeg);
    const tense = !!cfg.tense;
    const padOct = cfg.low ? 12 : 12;

    // ---- Pad chord
    for (const m of chord) {
      const midi = m + padOct;
      this._pad(midi, time, barDur * 1.08, 0.034, cfg.pad, cfg.bright);
    }

    // ---- Bass / drone
    if (mode === 'combat' || mode === 'boss') {
      const steps = 8;
      for (let i = 0; i < steps; i++) {
        const t = time + i * (beat / 2);
        this._tone({
          t, freq: midiToHz(rootNote - 12), type: 'sawtooth', dur: beat * 0.42, vol: 0.055,
          attack: 0.012, filterType: 'lowpass', filterFreq: 380, bus: musicBus,
        });
      }
    } else {
      this._tone({
        t: time, freq: midiToHz(rootNote - 12), type: 'sine', dur: barDur, vol: 0.11,
        attack: 0.45, hold: 0.7, bus: musicBus, reverbSend: 0.2,
      });
      if (cfg.low) {
        this._tone({
          t: time, freq: midiToHz(rootNote - 24), type: 'triangle', dur: barDur, vol: 0.09,
          attack: 0.6, hold: 0.65, bus: musicBus,
        });
      }
    }

    // ---- Arpeggio / pluck pattern
    const arpSteps = mode === 'boss' ? 16 : 8;
    const arpVol = mode === 'combat' ? 0.038 : mode === 'boss' ? 0.03 : 0.036;
    const pattern = [0, 2, 1, 2, 0, 1, 2, 1, 0, 2, 1, 2, 1, 0, 2, 1];
    for (let i = 0; i < arpSteps; i++) {
      const t = time + i * (barDur / arpSteps);
      const chance = mode === 'combat' || mode === 'boss' ? 0.92 : cfg.arp;
      if (Math.random() > chance) continue;
      let note;
      if (pattern[i % pattern.length] < 3) {
        note = chord[pattern[i % pattern.length]] + (cfg.low ? 24 : 12);
      } else {
        note = this._degToMidi(cfg, chordDeg + 4 + (i % 2)) + 12;
      }
      if (i % 8 === 7 && Math.random() < 0.4) note += 12;
      this._pluck(note, t, 0.42, arpVol, cfg.airy ? 'sine' : 'triangle');
    }

    // ---- Lead melody
    const leadType = cfg.lead;
    if (mode === 'explore' || mode === 'menu') {
      const notes = [2, 3].sort(() => Math.random() - 0.5).slice(0, Math.random() < 0.6 ? 2 : 1);
      let pos = 0;
      for (const n of notes) {
        const deg = chordDeg + [2, 4, 5, 7][n % 4];
        const t = time + pos * beat * 1.5;
        const len = beat * (Math.random() < 0.5 ? 1.4 : 2.2);
        this._lead(this._degToMidi(cfg, deg) + (leadType === 'choir' ? 24 : 12), t, len, 0.05, leadType);
        pos += 1.5 + Math.random() * 0.8;
        if (pos > 3.2) break;
      }
    } else if (mode === 'combat') {
      for (let i = 0; i < 4; i++) {
        if (Math.random() < 0.7) {
          const deg = chordDeg + [0, 2, 4, 1][i % 4];
          this._brass(this._degToMidi(cfg, deg) + 12, time + i * beat, beat * 0.5, 0.04);
        }
      }
    } else if (mode === 'boss') {
      for (let i = 0; i < 4; i++) {
        const t = time + i * beat;
        this._brass(chord[0] + 12, t, beat * 0.6, 0.05);
        if (i % 2 === 1) this._brass(chord[2] + 12, t + beat * 0.5, beat * 0.45, 0.045);
      }
    }

    // ---- Percussion
    if (mode === 'combat') {
      for (let b = 0; b < 4; b++) {
        const t = time + b * beat;
        if (b === 0 || b === 2) this._kick(t, 0.34);
        if (b === 1 || b === 3) this._snare(t, 0.16);
        this._hat(t, 0.055);
        this._hat(t + beat * 0.5, 0.04);
      }
    } else if (mode === 'boss') {
      for (let b = 0; b < 4; b++) {
        const t = time + b * beat;
        this._kick(t, 0.45);
        if (b === 1 || b === 3) this._snare(t, 0.2);
        this._hat(t + beat * 0.5, 0.05);
        this._hat(t + beat * 0.75, 0.035);
        this._tom(time + b * beat + beat * 0.5, 0.16);
        this._tom(time + b * beat + beat * 0.75, 0.11);
      }
      this._kick(time + beat * 2.5, 0.28);
    } else if (mode === 'explore' || mode === 'menu') {
      if (cfg.perc === 'frame') {
        this._frame(time, 0.12);
        this._frame(time + beat * 1.5, 0.07);
        this._frame(time + beat * 2.5, 0.1);
      } else if (cfg.perc === 'heavy') {
        this._frame(time, 0.13);
        this._frame(time + beat * 2, 0.09);
      } else if (cfg.perc === 'light') {
        this._shaker(time + beat, 0.04);
        this._shaker(time + beat * 3, 0.035);
      } else if (cfg.perc === 'none' && cfg.airy) {
        this._shaker(time + beat * 2, 0.022);
      }
    }
    return barDur;
  }

  _degToMidi(cfg, degree) {
    const sc = cfg.scale;
    const n = sc.length;
    const oct = Math.floor(degree / n);
    const idx = ((degree % n) + n) % n;
    return cfg.root + sc[idx] + 12 * oct;
  }

  // ---------------------------------------------------------- music voices
  _out(node, bus, reverbSend = 0) {
    if (bus === 'music') {
      node.connect(this.musicGain);
      if (reverbSend > 0 && this.reverb) {
        const s = this.ctx.createGain();
        s.gain.value = reverbSend;
        node.connect(s);
        s.connect(this.reverb);
      }
    } else {
      node.connect(this.sfxGain);
    }
  }

  _pad(midi, t, dur, vol, type, cutoff) {
    for (const det of [-6, 6]) {
      this._tone({
        t, freq: midiToHz(midi), type, dur, vol, attack: Math.min(0.9, dur * 0.3), hold: 0.72,
        detune: det, filterType: 'lowpass', filterFreq: cutoff, bus: musicBus, reverbSend: 0.9,
      });
    }
  }

  _pluck(midi, t, dur, vol, type = 'triangle') {
    const f = midiToHz(midi);
    this._tone({
      t, freq: f, type, dur, vol, attack: 0.006,
      filterType: 'lowpass', filterFreq: Math.min(6000, f * 4.5), bus: musicBus, reverbSend: 0.7,
    });
  }

  _lead(midi, t, dur, vol, kind) {
    try {
      const ctx = this.ctx;
      const f = midiToHz(midi);
      const osc = ctx.createOscillator();
      osc.type = kind === 'choir' ? 'sine' : kind === 'pluck' ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(f, t);
      const lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = 4.6 + Math.random() * 1.2;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = f * (kind === 'choir' ? 0.006 : 0.009);
      lfo.connect(lfoGain);
      lfoGain.connect(osc.frequency);
      const filt = ctx.createBiquadFilter();
      filt.type = 'lowpass';
      filt.frequency.value = kind === 'choir' ? 1400 : 2600;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + 0.14);
      g.gain.setValueAtTime(vol, t + Math.max(0.16, dur * 0.6));
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(filt);
      filt.connect(g);
      this._out(g, musicBus, 1);
      osc.start(t);
      lfo.start(t);
      osc.stop(t + dur + 0.05);
      lfo.stop(t + dur + 0.05);
      osc.onended = () => { try { g.disconnect(); } catch (e) { /* ignore */ } };
    } catch (e) { /* ignore */ }
  }

  _brass(midi, t, dur, vol) {
    this._tone({
      t, freq: midiToHz(midi), type: 'sawtooth', dur, vol, attack: 0.035, hold: 0.5,
      filterType: 'lowpass', filterFreq: 380, filterEnd: 1500, bus: musicBus, reverbSend: 0.6,
    });
  }

  _kick(t, vol) {
    this._tone({ t, freq: 130, freqEnd: 44, type: 'sine', dur: 0.22, vol, attack: 0.004, bus: musicBus });
    this._noise({ t, dur: 0.03, vol: vol * 0.25, type: 'lowpass', freq: 900, bus: musicBus });
  }

  _snare(t, vol) {
    this._noise({ t, dur: 0.16, vol, type: 'bandpass', freq: 1900, freqEnd: 1400, q: 0.8, bus: musicBus });
    this._tone({ t, freq: 190, freqEnd: 130, type: 'triangle', dur: 0.09, vol: vol * 0.5, bus: musicBus });
  }

  _hat(t, vol) {
    this._noise({ t, dur: 0.045, vol, type: 'highpass', freq: 7000, bus: musicBus });
  }

  _tom(t, vol) {
    this._tone({ t, freq: 140, freqEnd: 70, type: 'sine', dur: 0.18, vol, attack: 0.004, bus: musicBus });
  }

  _frame(t, vol) {
    this._tone({ t, freq: 105, freqEnd: 68, type: 'sine', dur: 0.2, vol, attack: 0.006, bus: musicBus });
    this._noise({ t, dur: 0.08, vol: vol * 0.4, type: 'bandpass', freq: 420, q: 1.1, bus: musicBus });
  }

  _shaker(t, vol) {
    this._noise({ t, dur: 0.055, vol, type: 'highpass', freq: 5200, bus: musicBus });
  }

  // --------------------------------------------------------- synth helpers
  _tone(o) {
    if (!this.ctx) return;
    try {
      const ctx = this.ctx;
      const t = o.t ?? ctx.currentTime;
      const dur = o.dur ?? 0.2;
      const vol = Math.max(0.0002, o.vol ?? 0.2);
      const osc = ctx.createOscillator();
      osc.type = o.type || 'sine';
      osc.frequency.setValueAtTime(Math.max(20, o.freq), t);
      if (o.freqEnd != null) osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.freqEnd), t + dur);
      if (o.detune) osc.detune.value = o.detune;
      let node = osc;
      if (o.filterType) {
        const f = ctx.createBiquadFilter();
        f.type = o.filterType;
        f.frequency.setValueAtTime(o.filterFreq || 1200, t);
        if (o.filterEnd) f.frequency.exponentialRampToValueAtTime(Math.max(20, o.filterEnd), t + dur);
        f.Q.value = 0.8;
        node.connect(f);
        node = f;
      }
      const g = ctx.createGain();
      const attack = Math.max(0.003, Math.min(o.attack ?? 0.005, dur * 0.85));
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + attack);
      if (o.hold) {
        g.gain.setValueAtTime(vol, t + Math.max(attack, dur * o.hold));
        g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(dur, attack + 0.03));
      } else {
        g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(dur, attack + 0.02));
      }
      node.connect(g);
      this._out(g, o.bus || 'sfx', o.reverbSend || 0);
      osc.start(t);
      osc.stop(t + dur + 0.06);
      osc.onended = () => { try { g.disconnect(); } catch (e) { /* ignore */ } };
    } catch (e) { /* ignore */ }
  }

  _noise(o) {
    if (!this.ctx || !this._noiseBuf) return;
    try {
      const ctx = this.ctx;
      const t = o.t ?? ctx.currentTime;
      const dur = o.dur ?? 0.15;
      const vol = Math.max(0.0002, o.vol ?? 0.2);
      const src = ctx.createBufferSource();
      src.buffer = this._noiseBuf;
      src.loop = true;
      const f = ctx.createBiquadFilter();
      f.type = o.type || 'lowpass';
      f.frequency.setValueAtTime(o.freq || 1200, t);
      if (o.freqEnd) f.frequency.exponentialRampToValueAtTime(Math.max(30, o.freqEnd), t + dur);
      f.Q.value = o.q ?? 0.8;
      const g = ctx.createGain();
      const attack = Math.max(0.002, Math.min(o.attack ?? 0.004, dur * 0.8));
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + attack);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      src.connect(f);
      f.connect(g);
      this._out(g, o.bus || 'sfx', o.reverbSend || 0);
      src.start(t, Math.random() * 1.5);
      src.stop(t + dur + 0.05);
      src.onended = () => { try { g.disconnect(); } catch (e) { /* ignore */ } };
    } catch (e) { /* ignore */ }
  }

  // -------------------------------------------------------------------- SFX
  sfx(name, opts = {}) {
    if (!this.ctx || this.ctx.state !== 'running' || !this.sfxGain) return;
    try {
      const now = this.ctx.currentTime;
      const last = this._lastSfx.get(name) || -1;
      if (now - last < 0.03) return;
      this._lastSfx.set(name, now);
      const fn = SFX[name];
      if (fn) fn(this, opts || {}, now + 0.002);
    } catch (e) { /* never throw from audio */ }
  }
}

// =====================================================================
// SFX recipes (each receives: audio system, opts, start time)
// =====================================================================
const arp = (a, t, notes, gap, dur, vol, type = 'triangle') => {
  notes.forEach((f, i) => a._tone({ t: t + i * gap, freq: f, type, dur, vol, attack: 0.008, reverbSend: 0.35 }));
};

const SFX = {
  swing(a, o, t) {
    a._noise({ t, dur: 0.16, vol: 0.2, type: 'bandpass', freq: 800, freqEnd: 2600, q: 1.1 });
  },
  hit(a, o, t) {
    a._tone({ t, freq: 170, freqEnd: 58, type: 'triangle', dur: 0.14, vol: 0.3, attack: 0.003 });
    a._noise({ t, dur: 0.08, vol: 0.2, type: 'lowpass', freq: 1500, freqEnd: 400 });
  },
  crit(a, o, t) {
    a._tone({ t, freq: 190, freqEnd: 55, type: 'triangle', dur: 0.18, vol: 0.34 });
    a._tone({ t, freq: 1320, freqEnd: 1980, type: 'sine', dur: 0.16, vol: 0.14 });
    a._noise({ t, dur: 0.12, vol: 0.22, type: 'bandpass', freq: 2600, freqEnd: 1200, q: 1 });
  },
  hurt(a, o, t) {
    a._tone({ t, freq: 240, freqEnd: 110, type: 'sawtooth', dur: 0.2, vol: 0.16, filterType: 'lowpass', filterFreq: 900 });
    a._noise({ t, dur: 0.1, vol: 0.12, type: 'bandpass', freq: 700, q: 0.8 });
  },
  block(a, o, t) {
    a._tone({ t, freq: 330, freqEnd: 260, type: 'square', dur: 0.1, vol: 0.1, filterType: 'lowpass', filterFreq: 1800 });
    a._tone({ t, freq: 494, type: 'triangle', dur: 0.12, vol: 0.1 });
    a._noise({ t, dur: 0.07, vol: 0.16, type: 'highpass', freq: 2600 });
  },
  parry(a, o, t) {
    a._tone({ t, freq: 1180, freqEnd: 2360, type: 'sine', dur: 0.22, vol: 0.2 });
    a._tone({ t, freq: 880, type: 'triangle', dur: 0.16, vol: 0.12 });
    a._noise({ t, dur: 0.1, vol: 0.16, type: 'highpass', freq: 4200 });
  },
  jump(a, o, t) {
    a._tone({ t, freq: 300, freqEnd: 680, type: 'sine', dur: 0.18, vol: 0.13 });
  },
  dodge(a, o, t) {
    a._noise({ t, dur: 0.2, vol: 0.16, type: 'bandpass', freq: 600, freqEnd: 1900, q: 1.2 });
  },
  step(a, o, t) {
    a._noise({ t, dur: 0.055, vol: 0.055, type: 'lowpass', freq: 480 });
  },
  cast(a, o, t) {
    a._tone({ t, freq: 420, freqEnd: 920, type: 'sine', dur: 0.26, vol: 0.16 });
    a._tone({ t: t + 0.04, freq: 840, freqEnd: 1500, type: 'triangle', dur: 0.24, vol: 0.07 });
    a._noise({ t, dur: 0.25, vol: 0.07, type: 'bandpass', freq: 2200, q: 0.7 });
  },
  fire(a, o, t) {
    a._noise({ t, dur: 0.5, vol: 0.26, type: 'lowpass', freq: 1400, freqEnd: 300 });
    a._tone({ t, freq: 140, freqEnd: 70, type: 'sawtooth', dur: 0.4, vol: 0.1, filterType: 'lowpass', filterFreq: 500 });
    a._noise({ t: t + 0.12, dur: 0.16, vol: 0.1, type: 'highpass', freq: 3200 });
  },
  ice(a, o, t) {
    a._tone({ t, freq: 1480, freqEnd: 920, type: 'triangle', dur: 0.28, vol: 0.13 });
    a._tone({ t: t + 0.05, freq: 1976, freqEnd: 1318, type: 'sine', dur: 0.24, vol: 0.09 });
    a._noise({ t, dur: 0.22, vol: 0.1, type: 'highpass', freq: 3600 });
  },
  lightning(a, o, t) {
    a._noise({ t, dur: 0.22, vol: 0.28, type: 'highpass', freq: 2800 });
    a._noise({ t: t + 0.05, dur: 0.3, vol: 0.14, type: 'bandpass', freq: 900, q: 0.5 });
    a._tone({ t, freq: 95, freqEnd: 42, type: 'sawtooth', dur: 0.3, vol: 0.16 });
  },
  wind(a, o, t) {
    a._noise({ t, dur: 0.45, vol: 0.2, type: 'bandpass', freq: 500, freqEnd: 1500, q: 0.9 });
  },
  earth(a, o, t) {
    a._tone({ t, freq: 90, freqEnd: 38, type: 'sine', dur: 0.42, vol: 0.34 });
    a._noise({ t, dur: 0.35, vol: 0.2, type: 'lowpass', freq: 420, freqEnd: 150 });
  },
  holy(a, o, t) {
    arp(a, t, [659, 880, 1318, 1760], 0.045, 0.5, 0.085, 'sine');
    a._noise({ t, dur: 0.4, vol: 0.05, type: 'highpass', freq: 5000 });
  },
  dark(a, o, t) {
    a._tone({ t, freq: 116, freqEnd: 52, type: 'sawtooth', dur: 0.5, vol: 0.16, filterType: 'lowpass', filterFreq: 420 });
    a._tone({ t: t + 0.06, freq: 123, freqEnd: 55, type: 'sawtooth', dur: 0.45, vol: 0.1, filterType: 'lowpass', filterFreq: 380 });
    a._noise({ t, dur: 0.4, vol: 0.08, type: 'lowpass', freq: 260 });
  },
  heal(a, o, t) {
    arp(a, t, [523, 659, 784, 1046], 0.07, 0.4, 0.085, 'sine');
  },
  explode(a, o, t) {
    a._noise({ t, dur: 0.65, vol: 0.42, type: 'lowpass', freq: 1600, freqEnd: 90 });
    a._tone({ t, freq: 100, freqEnd: 32, type: 'sine', dur: 0.5, vol: 0.35 });
  },
  arrow(a, o, t) {
    a._noise({ t, dur: 0.13, vol: 0.16, type: 'bandpass', freq: 1400, freqEnd: 3200, q: 1.4 });
    a._tone({ t, freq: 980, freqEnd: 420, type: 'triangle', dur: 0.12, vol: 0.05 });
  },
  pickup(a, o, t) {
    a._tone({ t, freq: 660, freqEnd: 990, type: 'sine', dur: 0.14, vol: 0.14 });
  },
  coin(a, o, t) {
    a._tone({ t, freq: 1318, type: 'triangle', dur: 0.1, vol: 0.1 });
    a._tone({ t: t + 0.07, freq: 1760, type: 'triangle', dur: 0.18, vol: 0.1 });
  },
  ui(a, o, t) {
    a._tone({ t, freq: 720, freqEnd: 820, type: 'sine', dur: 0.055, vol: 0.09 });
  },
  open(a, o, t) {
    a._tone({ t, freq: 320, freqEnd: 560, type: 'sine', dur: 0.13, vol: 0.1 });
  },
  close(a, o, t) {
    a._tone({ t, freq: 560, freqEnd: 300, type: 'sine', dur: 0.13, vol: 0.1 });
  },
  error(a, o, t) {
    a._tone({ t, freq: 170, type: 'square', dur: 0.09, vol: 0.08, filterType: 'lowpass', filterFreq: 800 });
    a._tone({ t: t + 0.1, freq: 140, type: 'square', dur: 0.12, vol: 0.08, filterType: 'lowpass', filterFreq: 800 });
  },
  levelup(a, o, t) {
    arp(a, t, [523, 659, 784, 1046, 1318], 0.085, 0.6, 0.11, 'triangle');
    a._noise({ t, dur: 0.6, vol: 0.05, type: 'highpass', freq: 6000 });
  },
  quest(a, o, t) {
    arp(a, t, [660, 880, 1100, 1320], 0.09, 0.45, 0.1, 'sine');
  },
  chest(a, o, t) {
    a._noise({ t, dur: 0.18, vol: 0.12, type: 'bandpass', freq: 420, q: 1.2 });
    arp(a, t + 0.16, [523, 659, 784, 1046], 0.07, 0.35, 0.09, 'triangle');
  },
  portal(a, o, t) {
    a._tone({ t, freq: 180, freqEnd: 820, type: 'sine', dur: 0.8, vol: 0.16 });
    a._tone({ t, freq: 240, freqEnd: 1040, type: 'triangle', dur: 0.8, vol: 0.07 });
    a._noise({ t, dur: 0.8, vol: 0.1, type: 'bandpass', freq: 600, freqEnd: 2400, q: 0.7 });
  },
  die(a, o, t) {
    a._tone({ t, freq: 320, freqEnd: 70, type: 'sawtooth', dur: 0.7, vol: 0.18, filterType: 'lowpass', filterFreq: 900, filterEnd: 200 });
    a._noise({ t, dur: 0.4, vol: 0.12, type: 'lowpass', freq: 500 });
  },
  boss_roar(a, o, t) {
    a._tone({ t, freq: 75, freqEnd: 44, type: 'sawtooth', dur: 0.95, vol: 0.26, filterType: 'lowpass', filterFreq: 600, filterEnd: 250 });
    a._tone({ t, freq: 52, freqEnd: 40, type: 'sine', dur: 0.9, vol: 0.3 });
    a._noise({ t, dur: 0.85, vol: 0.16, type: 'bandpass', freq: 420, freqEnd: 180, q: 0.8 });
  },
  roll(a, o, t) {
    a._noise({ t, dur: 0.6, vol: 0.12, type: 'bandpass', freq: 500, freqEnd: 2600, q: 1.2 });
    a._tone({ t, freq: 380, freqEnd: 960, type: 'sine', dur: 0.6, vol: 0.1 });
  },
  reveal(a, o, t) {
    const r = Math.max(0, Math.min(5, o.rarity | 0));
    const chords = [
      [523, 659],
      [523, 659, 784],
      [523, 659, 784, 1046],
      [523, 659, 784, 1046, 1318],
      [523, 659, 784, 1046, 1318, 1568],
      [523, 659, 784, 1046, 1318, 1568, 2093],
    ];
    const notes = chords[r];
    arp(a, t, notes, 0.055, 0.55, 0.1 + r * 0.012, r >= 3 ? 'triangle' : 'sine');
    if (r >= 3) a._tone({ t, freq: 130.8, type: 'sine', dur: 0.9, vol: 0.16 });
    if (r >= 4) a._noise({ t, dur: 0.9, vol: 0.06, type: 'highpass', freq: 5200 });
    if (r === 5) {
      a._tone({ t, freq: 261.6, freqEnd: 329.6, type: 'sawtooth', dur: 0.9, vol: 0.08, filterType: 'lowpass', filterFreq: 900 });
      arp(a, t + 0.35, [1568, 1760, 2093, 2637], 0.07, 0.4, 0.07, 'sine');
    }
  },
  victory(a, o, t) {
    arp(a, t, [523, 659, 784, 1046, 784, 1046], 0.11, 0.5, 0.11, 'triangle');
    a._tone({ t: t + 0.66, freq: 261.6, type: 'triangle', dur: 1.2, vol: 0.12, hold: 0.6 });
    a._tone({ t: t + 0.66, freq: 329.6, type: 'triangle', dur: 1.2, vol: 0.1, hold: 0.6 });
    a._tone({ t: t + 0.66, freq: 392, type: 'triangle', dur: 1.2, vol: 0.1, hold: 0.6 });
    a._tone({ t: t + 0.66, freq: 523.2, type: 'sine', dur: 1.2, vol: 0.1, hold: 0.6 });
  },
};

export default AudioSystem;
