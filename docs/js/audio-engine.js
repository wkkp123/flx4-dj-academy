/**
 * FLX4 DJ Academy — Pioneer DDJ-FLX4 Web Audio Engine
 * Full dual-deck DJ mixer with:
 * - Independent Deck 1 & Deck 2 playback, pitch/tempo, scratch/nudge, Beat Sync
 * - 3-Band Isolator EQ (High / Mid / Low), Trim, Channel Fader, Crossfader
 * - Filter / Smart CFX (LPF/HPF + Echo/Reverb composite)
 * - Smart Fader (FLX4 signature auto BPM + Bass Swap + Echo transition)
 * - Hot Cues (8/deck), Beat Loop (8/deck), Pad FX (8/deck), Sampler (8 pads)
 * - Beat FX unit + real-time VU meters
 */

export class DeckEngine {
  constructor(ctx, id, masterBus, fxSendBus) {
    this.ctx = ctx;
    this.id = id; // 1 or 2
    this.track = null;
    this.buffer = null;

    // Playback state
    this.isPlaying = false;
    this.offset = 0; // track position in seconds
    this.startTime = 0; // ctx.currentTime when source started
    this.source = null;

    // Tempo & Pitch
    this.tempoPercent = 0; // -16 to +16
    this.nudgeRate = 1.0; // temporary jog bend
    this.smartRateOverride = null; // used when Smart Fader interpolates BPM
    this.syncEnabled = false;

    // Cue & Hot Cues
    this.cuePoint = 0;
    this.hotCues = new Array(8).fill(null);

    // Loop
    this.loopActive = false;
    this.loopStart = 0;
    this.loopEnd = 0;
    this.loopBeats = 0;

    // Mixer params
    this.trim = 1.0; // 0..2
    this.eqHigh = 0; // -1..+1
    this.eqMid = 0;
    this.eqLow = 0;
    this.cfxValue = 0; // -1..+1 (LPF .. HPF)
    this.smartCfx = false;
    this.fader = 0.85; // 0..1
    this.crossfaderGain = 1.0;
    this.cueHeadphone = false;
    this.smartBassCut = 0; // 0..1 applied by Smart Fader
    this.smartEchoSend = 0; // 0..1 applied by Smart Fader

    // Audio Graph:
    // source -> trimNode -> eqLow -> eqMid -> eqHigh -> lpf -> hpf -> faderNode -> xfaderNode -> masterBus
    //                                                             \-> cfxEchoSend -> cfxDelay -> cfxFeedback -> faderNode
    //                                                             \-> analyser
    this.trimNode = ctx.createGain();
    this.trimNode.gain.value = this.trim;

    this.eqLowNode = ctx.createBiquadFilter();
    this.eqLowNode.type = 'lowshelf';
    this.eqLowNode.frequency.value = 250;

    this.eqMidNode = ctx.createBiquadFilter();
    this.eqMidNode.type = 'peaking';
    this.eqMidNode.frequency.value = 1050;
    this.eqMidNode.Q.value = 0.9;

    this.eqHighNode = ctx.createBiquadFilter();
    this.eqHighNode.type = 'highshelf';
    this.eqHighNode.frequency.value = 2800;

    this.lpfNode = ctx.createBiquadFilter();
    this.lpfNode.type = 'lowpass';
    this.lpfNode.frequency.value = 20000;
    this.lpfNode.Q.value = 1.0;

    this.hpfNode = ctx.createBiquadFilter();
    this.hpfNode.type = 'highpass';
    this.hpfNode.frequency.value = 20;
    this.hpfNode.Q.value = 1.0;

    // Smart CFX / Pad FX Echo Loop per deck
    this.cfxEchoSend = ctx.createGain();
    this.cfxEchoSend.gain.value = 0;
    this.cfxDelay = ctx.createDelay(2.0);
    this.cfxDelay.delayTime.value = 0.25;
    this.cfxFeedback = ctx.createGain();
    this.cfxFeedback.gain.value = 0.45;
    this.cfxEchoFilter = ctx.createBiquadFilter();
    this.cfxEchoFilter.type = 'highpass';
    this.cfxEchoFilter.frequency.value = 350;

    this.faderNode = ctx.createGain();
    this.faderNode.gain.value = this.fader;

    this.xfaderNode = ctx.createGain();
    this.xfaderNode.gain.value = 1.0;

    this.fxSendNode = ctx.createGain();
    this.fxSendNode.gain.value = 0;

    this.analyser = ctx.createAnalyser();
    this.analyser.fftSize = 256;
    this.meterData = new Uint8Array(this.analyser.frequencyBinCount);

    // Connect chain
    this.trimNode.connect(this.eqLowNode);
    this.eqLowNode.connect(this.eqMidNode);
    this.eqMidNode.connect(this.eqHighNode);
    this.eqHighNode.connect(this.lpfNode);
    this.lpfNode.connect(this.hpfNode);
    this.hpfNode.connect(this.faderNode);

    // Smart CFX echo branch
    this.hpfNode.connect(this.cfxEchoSend);
    this.cfxEchoSend.connect(this.cfxDelay);
    this.cfxDelay.connect(this.cfxEchoFilter);
    this.cfxEchoFilter.connect(this.cfxFeedback);
    this.cfxFeedback.connect(this.cfxDelay);
    this.cfxEchoFilter.connect(this.faderNode);

    this.faderNode.connect(this.analyser);
    this.faderNode.connect(this.xfaderNode);
    this.xfaderNode.connect(masterBus);
    this.xfaderNode.connect(this.fxSendNode);
    this.fxSendNode.connect(fxSendBus);

    // Pad FX state
    this.activePadFx = null;
  }

  loadTrack(track, audioBuffer) {
    this.stopSource();
    this.isPlaying = false;
    this.track = track;
    this.buffer = audioBuffer;
    this.offset = track.beatOffset || 0;
    this.cuePoint = this.offset;
    this.hotCues = track.hotCues ? [...track.hotCues] : new Array(8).fill(null);
    this.loopActive = false;
    this.loopBeats = 0;
    this.tempoPercent = 0;
    this.syncEnabled = false;
    this.smartRateOverride = null;
    this.updateEchoTempo();
  }

  getPlaybackRate() {
    if (this.smartRateOverride !== null) {
      return Math.max(0.5, Math.min(2.0, this.smartRateOverride * this.nudgeRate));
    }
    return Math.max(0.5, Math.min(2.0, (1 + this.tempoPercent / 100) * this.nudgeRate));
  }

  getEffectiveBpm() {
    if (!this.track) return 0;
    return this.track.bpm * this.getPlaybackRate();
  }

  getCurrentTime() {
    if (!this.buffer) return 0;
    if (!this.isPlaying) return this.offset;
    const elapsed = (this.ctx.currentTime - this.startTime) * this.getPlaybackRate();
    let pos = this.offset + elapsed;
    if (this.loopActive && this.loopEnd > this.loopStart) {
      if (pos >= this.loopEnd) {
        pos = this.loopStart + ((pos - this.loopStart) % (this.loopEnd - this.loopStart));
      }
    }
    return Math.max(0, Math.min(this.buffer.duration, pos));
  }

  startSourceFrom(pos) {
    if (!this.buffer) return;
    this.stopSource();

    const safePos = Math.max(0, Math.min(this.buffer.duration - 0.01, pos));
    const src = this.ctx.createBufferSource();
    src.buffer = this.buffer;
    src.playbackRate.value = this.getPlaybackRate();

    if (this.loopActive && this.loopEnd > this.loopStart) {
      src.loop = true;
      src.loopStart = this.loopStart;
      src.loopEnd = this.loopEnd;
    }

    src.connect(this.trimNode);
    src.onended = () => {
      if (this.source === src && this.isPlaying && !this.loopActive) {
        const current = this.getCurrentTime();
        if (current >= this.buffer.duration - 0.08) {
          this.isPlaying = false;
          this.offset = 0;
          this.source = null;
        }
      }
    };

    src.start(0, safePos);
    this.source = src;
    this.offset = safePos;
    this.startTime = this.ctx.currentTime;
    this.isPlaying = true;
  }

  stopSource() {
    if (this.source) {
      try {
        this.source.onended = null;
        this.source.stop();
        this.source.disconnect();
      } catch (_) {}
      this.source = null;
    }
  }

  play() {
    if (!this.buffer) return;
    if (this.isPlaying) return;
    if (this.offset >= this.buffer.duration - 0.05) this.offset = 0;
    this.startSourceFrom(this.offset);
  }

  pause() {
    if (!this.isPlaying) return;
    this.offset = this.getCurrentTime();
    this.stopSource();
    this.isPlaying = false;
  }

  togglePlay() {
    if (this.isPlaying) this.pause();
    else this.play();
  }

  cuePress() {
    if (!this.buffer) return;
    if (this.isPlaying) {
      // Stop and jump back to cue point (classic Pioneer behavior)
      this.stopSource();
      this.isPlaying = false;
      this.offset = this.cuePoint;
    } else {
      // If paused away from cue point, set new cue point; else preview while held
      const dist = Math.abs(this.offset - this.cuePoint);
      if (dist > 0.08) {
        this.cuePoint = this.offset;
      } else {
        this.startSourceFrom(this.cuePoint);
        this._cuePreviewing = true;
      }
    }
  }

  cueRelease() {
    if (this._cuePreviewing) {
      this._cuePreviewing = false;
      this.stopSource();
      this.isPlaying = false;
      this.offset = this.cuePoint;
    }
  }

  seek(timeSec) {
    if (!this.buffer) return;
    const clamped = Math.max(0, Math.min(this.buffer.duration - 0.02, timeSec));
    if (this.isPlaying) {
      this.startSourceFrom(clamped);
    } else {
      this.offset = clamped;
    }
  }

  setTempoPercent(pct) {
    // Re-anchor offset before changing playbackRate so getCurrentTime stays continuous
    if (this.isPlaying) {
      this.offset = this.getCurrentTime();
      this.startTime = this.ctx.currentTime;
    }
    this.tempoPercent = Math.max(-16, Math.min(16, pct));
    this.applyPlaybackRate();
    this.updateEchoTempo();
  }

  setSmartRateOverride(rate) {
    if (this.isPlaying) {
      this.offset = this.getCurrentTime();
      this.startTime = this.ctx.currentTime;
    }
    this.smartRateOverride = rate;
    this.applyPlaybackRate();
  }

  applyPlaybackRate() {
    if (this.source) {
      this.source.playbackRate.setTargetAtTime(this.getPlaybackRate(), this.ctx.currentTime, 0.015);
    }
  }

  jogScratch(deltaSec) {
    if (!this.buffer) return;
    const target = this.getCurrentTime() + deltaSec;
    this.seek(target);
  }

  setNudge(factor) {
    if (this.isPlaying) {
      this.offset = this.getCurrentTime();
      this.startTime = this.ctx.currentTime;
    }
    this.nudgeRate = factor;
    this.applyPlaybackRate();
  }

  syncTo(otherDeck) {
    if (!this.track || !otherDeck.track) return false;
    const targetBpm = otherDeck.getEffectiveBpm();
    if (!targetBpm || !this.track.bpm) return false;

    // Adjust BPM (with half/double awareness)
    let ratio = targetBpm / this.track.bpm;
    if (ratio > 1.4) ratio /= 2;
    if (ratio < 0.7) ratio *= 2;
    const newTempoPct = (ratio - 1) * 100;
    this.setTempoPercent(Math.max(-16, Math.min(16, newTempoPct)));

    // Beat-grid phase alignment if both are playing
    if (otherDeck.isPlaying && this.isPlaying) {
      const otherBeatLen = 60 / otherDeck.track.bpm;
      const otherPos = otherDeck.getCurrentTime() - (otherDeck.track.beatOffset || 0);
      const otherPhase = ((otherPos % otherBeatLen) + otherBeatLen) % otherBeatLen / otherBeatLen;

      const myBeatLen = 60 / this.track.bpm;
      const myPos = this.getCurrentTime() - (this.track.beatOffset || 0);
      const myBeatIdx = Math.round(myPos / myBeatLen);
      const alignedTime = (this.track.beatOffset || 0) + (myBeatIdx + otherPhase) * myBeatLen;
      this.seek(alignedTime);
    }

    this.syncEnabled = true;
    return true;
  }

  // Hot Cues
  triggerHotCue(index, clearMode = false) {
    if (!this.buffer) return;
    if (clearMode) {
      this.hotCues[index] = null;
      return;
    }
    if (this.hotCues[index] === null) {
      this.hotCues[index] = this.getCurrentTime();
    } else {
      this.startSourceFrom(this.hotCues[index]);
    }
  }

  // Beat Loop
  setBeatLoop(beats) {
    if (!this.buffer || !this.track) return;
    if (beats === 0 || (this.loopActive && this.loopBeats === beats)) {
      this.exitLoop();
      return;
    }
    const beatSec = 60 / (this.track.bpm || 124);
    const nowPos = this.getCurrentTime();
    // Snap loop start to nearest beat grid
    const beatOffset = this.track.beatOffset || 0;
    const nearestBeat = Math.round((nowPos - beatOffset) / beatSec);
    const start = Math.max(0, beatOffset + nearestBeat * beatSec);
    const end = Math.min(this.buffer.duration - 0.02, start + beatSec * beats);

    if (end - start > 0.05) {
      this.loopActive = true;
      this.loopStart = start;
      this.loopEnd = end;
      this.loopBeats = beats;
      if (this.isPlaying) {
        this.startSourceFrom(Math.max(start, Math.min(end - 0.02, nowPos)));
      }
    }
  }

  exitLoop() {
    if (!this.loopActive) return;
    const pos = this.getCurrentTime();
    this.loopActive = false;
    this.loopBeats = 0;
    if (this.source) {
      this.source.loop = false;
    }
    if (this.isPlaying) {
      this.startSourceFrom(pos);
    }
  }

  // Mixer Controls
  setTrim(val) {
    this.trim = val;
    this.trimNode.gain.setTargetAtTime(val, this.ctx.currentTime, 0.015);
  }

  setEq(band, val) {
    // val in -1..+1 -> -26dB (isolator kill) to +6dB
    const db = val < 0 ? val * 26 : val * 6;
    if (band === 'high') {
      this.eqHigh = val;
      this.eqHighNode.gain.setTargetAtTime(db, this.ctx.currentTime, 0.015);
    } else if (band === 'mid') {
      this.eqMid = val;
      this.eqMidNode.gain.setTargetAtTime(db, this.ctx.currentTime, 0.015);
    } else if (band === 'low') {
      this.eqLow = val;
      this.updateLowEq();
    }
  }

  updateLowEq() {
    const baseDb = this.eqLow < 0 ? this.eqLow * 26 : this.eqLow * 6;
    const smartCutDb = -this.smartBassCut * 24;
    this.eqLowNode.gain.setTargetAtTime(Math.max(-32, baseDb + smartCutDb), this.ctx.currentTime, 0.02);
  }

  setCfx(val) {
    this.cfxValue = Math.max(-1, Math.min(1, val));
    const now = this.ctx.currentTime;
    const absV = Math.abs(this.cfxValue);

    if (this.cfxValue < -0.04) {
      // Low-pass filter sweep (20kHz -> 180Hz)
      const freq = 20000 * Math.pow(180 / 20000, absV);
      this.lpfNode.frequency.setTargetAtTime(freq, now, 0.02);
      this.lpfNode.Q.setTargetAtTime(this.smartCfx ? 1.5 + absV * 5 : 1.0 + absV * 2.5, now, 0.02);
      this.hpfNode.frequency.setTargetAtTime(20, now, 0.02);
    } else if (this.cfxValue > 0.04) {
      // High-pass filter sweep (20Hz -> 6500Hz)
      const freq = 20 * Math.pow(6500 / 20, absV);
      this.hpfNode.frequency.setTargetAtTime(freq, now, 0.02);
      this.hpfNode.Q.setTargetAtTime(this.smartCfx ? 1.5 + absV * 5 : 1.0 + absV * 2.5, now, 0.02);
      this.lpfNode.frequency.setTargetAtTime(20000, now, 0.02);
    } else {
      this.lpfNode.frequency.setTargetAtTime(20000, now, 0.02);
      this.lpfNode.Q.setTargetAtTime(1.0, now, 0.02);
      this.hpfNode.frequency.setTargetAtTime(20, now, 0.02);
      this.hpfNode.Q.setTargetAtTime(1.0, now, 0.02);
    }

    // Smart CFX adds automatic composite Echo & Resonance!
    const echoAmt = this.smartCfx ? absV * 0.62 : 0;
    this.updateEchoSend(Math.max(echoAmt, this.smartEchoSend));
  }

  updateEchoSend(amount) {
    this.cfxEchoSend.gain.setTargetAtTime(amount, this.ctx.currentTime, 0.02);
  }

  updateEchoTempo() {
    const bpm = this.getEffectiveBpm() || 124;
    const halfBeat = (60 / bpm) * 0.5;
    this.cfxDelay.delayTime.setTargetAtTime(Math.max(0.08, Math.min(1.0, halfBeat)), this.ctx.currentTime, 0.02);
  }

  setFader(val) {
    this.fader = Math.max(0, Math.min(1, val));
    this.faderNode.gain.setTargetAtTime(this.fader, this.ctx.currentTime, 0.012);
  }

  setCrossfaderGain(gain) {
    this.crossfaderGain = gain;
    this.xfaderNode.gain.setTargetAtTime(gain, this.ctx.currentTime, 0.015);
  }

  // Pad FX momentary trigger
  setPadFx(fxId, active) {
    const now = this.ctx.currentTime;
    if (!active) {
      this.activePadFx = null;
      this.setCfx(this.cfxValue);
      this.setNudge(1.0);
      return;
    }
    this.activePadFx = fxId;
    const bpm = this.getEffectiveBpm() || 124;
    const beatSec = 60 / bpm;

    switch (fxId) {
      case 'echo-half':
        this.cfxDelay.delayTime.setTargetAtTime(beatSec * 0.5, now, 0.01);
        this.cfxFeedback.gain.setTargetAtTime(0.62, now, 0.01);
        this.updateEchoSend(0.75);
        break;
      case 'echo-quarter':
        this.cfxDelay.delayTime.setTargetAtTime(beatSec * 0.25, now, 0.01);
        this.cfxFeedback.gain.setTargetAtTime(0.58, now, 0.01);
        this.updateEchoSend(0.72);
        break;
      case 'hpf-build':
        this.hpfNode.frequency.setTargetAtTime(1400, now, 0.03);
        this.hpfNode.Q.setTargetAtTime(4.5, now, 0.03);
        break;
      case 'lpf-underwater':
        this.lpfNode.frequency.setTargetAtTime(480, now, 0.03);
        this.lpfNode.Q.setTargetAtTime(3.2, now, 0.03);
        break;
      case 'vinyl-brake':
        this.setNudge(0.62);
        break;
      case 'pitch-up':
        this.setNudge(1.12);
        break;
      case 'echo-out':
        this.cfxDelay.delayTime.setTargetAtTime(beatSec * 0.75, now, 0.01);
        this.cfxFeedback.gain.setTargetAtTime(0.72, now, 0.01);
        this.updateEchoSend(0.85);
        break;
      case 'radio-cut':
        this.hpfNode.frequency.setTargetAtTime(750, now, 0.02);
        this.lpfNode.frequency.setTargetAtTime(2400, now, 0.02);
        break;
    }
  }

  getMeterLevel() {
    if (!this.isPlaying) return 0;
    this.analyser.getByteTimeDomainData(this.meterData);
    let max = 0;
    for (let i = 0; i < this.meterData.length; i++) {
      const v = Math.abs(this.meterData[i] - 128) / 128;
      if (v > max) max = v;
    }
    return Math.min(1, max * 1.45);
  }
}

export class FLX4AudioEngine {
  constructor() {
    this.ctx = null;
    this.decks = {};
    this.crossfader = 0; // -1 (Deck 1) .. 0 (Center) .. +1 (Deck 2)
    this.smartFader = false;
    this.smartCfx = false;
    this.masterVolume = 0.85;

    // Beat FX unit
    this.beatFxType = 'echo'; // echo | reverb | flanger | hpf
    this.beatFxChannel = 'master'; // 1 | 2 | master
    this.beatFxDepth = 0.5;
    this.beatFxOn = false;
  }

  init() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return this.ctx;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AudioCtx();

    // Master bus & limiter
    this.masterBus = this.ctx.createGain();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = this.masterVolume;

    this.limiter = this.ctx.createDynamicsCompressor();
    this.limiter.threshold.value = -2;
    this.limiter.ratio.value = 12;

    this.masterAnalyser = this.ctx.createAnalyser();
    this.masterAnalyser.fftSize = 256;
    this.masterMeterData = new Uint8Array(this.masterAnalyser.frequencyBinCount);

    // Global Beat FX send bus
    this.fxSendBus = this.ctx.createGain();
    this.fxDelay = this.ctx.createDelay(2.0);
    this.fxDelay.delayTime.value = 0.36;
    this.fxFeedback = this.ctx.createGain();
    this.fxFeedback.gain.value = 0.52;
    this.fxWetGain = this.ctx.createGain();
    this.fxWetGain.gain.value = 0;
    this.fxFilter = this.ctx.createBiquadFilter();
    this.fxFilter.type = 'bandpass';
    this.fxFilter.frequency.value = 1200;
    this.fxFilter.Q.value = 0.7;

    this.fxSendBus.connect(this.fxDelay);
    this.fxDelay.connect(this.fxFilter);
    this.fxFilter.connect(this.fxFeedback);
    this.fxFeedback.connect(this.fxDelay);
    this.fxFilter.connect(this.fxWetGain);
    this.fxWetGain.connect(this.masterGain);

    this.masterBus.connect(this.masterGain);
    this.masterGain.connect(this.limiter);
    this.limiter.connect(this.masterAnalyser);
    this.masterAnalyser.connect(this.ctx.destination);

    // Create Deck 1 & Deck 2
    this.decks[1] = new DeckEngine(this.ctx, 1, this.masterBus, this.fxSendBus);
    this.decks[2] = new DeckEngine(this.ctx, 2, this.masterBus, this.fxSendBus);

    this.setCrossfader(0);
    return this.ctx;
  }

  ensureResumed() {
    if (!this.ctx) this.init();
    if (this.ctx.state === 'suspended') this.ctx.resume();
  }

  setMasterVolume(val) {
    this.masterVolume = Math.max(0, Math.min(1.2, val));
    if (this.masterGain) {
      this.masterGain.gain.setTargetAtTime(this.masterVolume, this.ctx.currentTime, 0.015);
    }
  }

  setCrossfader(val) {
    this.crossfader = Math.max(-1, Math.min(1, val));
    if (!this.ctx) return;

    // Equal-power crossfade curve
    const t = (this.crossfader + 1) / 2; // 0 (Deck 1) .. 1 (Deck 2)
    const gain1 = Math.cos(t * Math.PI * 0.5);
    const gain2 = Math.sin(t * Math.PI * 0.5);

    this.decks[1].setCrossfaderGain(gain1);
    this.decks[2].setCrossfaderGain(gain2);

    this.applySmartFader(t);
  }

  setSmartFader(enabled) {
    this.smartFader = enabled;
    if (!this.ctx) return;
    if (!enabled) {
      // Reset overrides cleanly
      [1, 2].forEach((id) => {
        const d = this.decks[id];
        d.setSmartRateOverride(null);
        d.smartBassCut = 0;
        d.smartEchoSend = 0;
        d.updateLowEq();
        d.setCfx(d.cfxValue);
      });
    } else {
      this.applySmartFader((this.crossfader + 1) / 2);
    }
  }

  applySmartFader(t) {
    if (!this.smartFader) return;
    const d1 = this.decks[1];
    const d2 = this.decks[2];

    // 1. Automatic Bass Swap: smoothly cuts low-end of the secondary deck
    d1.smartBassCut = t > 0.5 ? (t - 0.5) * 2 : 0;
    d2.smartBassCut = t < 0.5 ? (0.5 - t) * 2 : 0;
    d1.updateLowEq();
    d2.updateLowEq();

    // 2. Subtle Echo wash during crossfade sweep (peaks around 0.25 and 0.75)
    const sweepAmt = Math.sin(t * Math.PI) * 0.42;
    d1.smartEchoSend = t > 0.35 ? sweepAmt : 0;
    d2.smartEchoSend = t < 0.65 ? sweepAmt : 0;
    d1.setCfx(d1.cfxValue);
    d2.setCfx(d2.cfxValue);

    // 3. Automatic BPM Interpolation between Deck 1 and Deck 2
    if (d1.track && d2.track && d1.track.bpm && d2.track.bpm) {
      const targetBpm = d1.track.bpm * (1 - t) + d2.track.bpm * t;
      d1.setSmartRateOverride(targetBpm / d1.track.bpm);
      d2.setSmartRateOverride(targetBpm / d2.track.bpm);
    }
  }

  setSmartCfx(enabled) {
    this.smartCfx = enabled;
    if (!this.ctx) return;
    [1, 2].forEach((id) => {
      this.decks[id].smartCfx = enabled;
      this.decks[id].setCfx(this.decks[id].cfxValue);
    });
  }

  updateBeatFx({ type, channel, depth, on } = {}) {
    if (type !== undefined) this.beatFxType = type;
    if (channel !== undefined) this.beatFxChannel = channel;
    if (depth !== undefined) this.beatFxDepth = depth;
    if (on !== undefined) this.beatFxOn = on;
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const masterDeck = this.getMasterDeck();
    const bpm = (masterDeck && masterDeck.getEffectiveBpm()) || 124;
    const beatSec = 60 / bpm;

    if (this.beatFxType === 'echo') {
      this.fxDelay.delayTime.setTargetAtTime(beatSec * 0.75, now, 0.02);
      this.fxFeedback.gain.setTargetAtTime(0.55, now, 0.02);
      this.fxFilter.type = 'highpass';
      this.fxFilter.frequency.setTargetAtTime(300, now, 0.02);
    } else if (this.beatFxType === 'reverb') {
      this.fxDelay.delayTime.setTargetAtTime(0.065, now, 0.02);
      this.fxFeedback.gain.setTargetAtTime(0.76, now, 0.02);
      this.fxFilter.type = 'lowpass';
      this.fxFilter.frequency.setTargetAtTime(3200, now, 0.02);
    } else if (this.beatFxType === 'flanger') {
      this.fxDelay.delayTime.setTargetAtTime(0.012, now, 0.02);
      this.fxFeedback.gain.setTargetAtTime(0.72, now, 0.02);
      this.fxFilter.type = 'bandpass';
      this.fxFilter.frequency.setTargetAtTime(1400, now, 0.02);
    } else if (this.beatFxType === 'roll') {
      this.fxDelay.delayTime.setTargetAtTime(beatSec * 0.25, now, 0.02);
      this.fxFeedback.gain.setTargetAtTime(0.68, now, 0.02);
      this.fxFilter.type = 'highpass';
      this.fxFilter.frequency.setTargetAtTime(120, now, 0.02);
    }

    const send1 = this.beatFxOn && (this.beatFxChannel === '1' || this.beatFxChannel === 'master') ? 1 : 0;
    const send2 = this.beatFxOn && (this.beatFxChannel === '2' || this.beatFxChannel === 'master') ? 1 : 0;
    this.decks[1].fxSendNode.gain.setTargetAtTime(send1, now, 0.02);
    this.decks[2].fxSendNode.gain.setTargetAtTime(send2, now, 0.02);
    this.fxWetGain.gain.setTargetAtTime(this.beatFxOn ? this.beatFxDepth * 0.85 : 0, now, 0.02);
  }

  getMasterDeck() {
    const d1 = this.decks[1];
    const d2 = this.decks[2];
    if (!d1 || !d2) return null;
    if (d1.isPlaying && !d2.isPlaying) return d1;
    if (d2.isPlaying && !d1.isPlaying) return d2;
    if (d1.isPlaying && d2.isPlaying) {
      return this.crossfader <= 0 ? d1 : d2;
    }
    if (d1.track) return d1;
    if (d2.track) return d2;
    return null;
  }

  getMasterMeterLevel() {
    if (!this.masterAnalyser) return 0;
    this.masterAnalyser.getByteTimeDomainData(this.masterMeterData);
    let max = 0;
    for (let i = 0; i < this.masterMeterData.length; i++) {
      const v = Math.abs(this.masterMeterData[i] - 128) / 128;
      if (v > max) max = v;
    }
    return Math.min(1, max * 1.45);
  }

  /**
   * Built-in DJ Sampler Synthesizer (8 iconic DJ FX sounds)
   */
  triggerSample(sampleIndex) {
    this.ensureResumed();
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const out = this.masterGain;

    const makeNoise = (dur) => {
      const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const src = ctx.createBufferSource();
      src.buffer = buf;
      return src;
    };

    switch (sampleIndex) {
      case 0: { // Airhorn
        [440, 554.37, 659.25].forEach((f) => {
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(f * 0.92, now);
          osc.frequency.linearRampToValueAtTime(f, now + 0.04);
          g.gain.setValueAtTime(0.14, now);
          g.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
          osc.connect(g);
          g.connect(out);
          osc.start(now);
          osc.stop(now + 0.56);
        });
        break;
      }
      case 1: { // Laser Zap
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(1800, now);
        osc.frequency.exponentialRampToValueAtTime(90, now + 0.35);
        g.gain.setValueAtTime(0.28, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
        osc.connect(g);
        g.connect(out);
        osc.start(now);
        osc.stop(now + 0.37);
        break;
      }
      case 2: { // Sub Drop
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(110, now);
        osc.frequency.exponentialRampToValueAtTime(32, now + 0.9);
        g.gain.setValueAtTime(0.55, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.95);
        osc.connect(g);
        g.connect(out);
        osc.start(now);
        osc.stop(now + 0.96);
        break;
      }
      case 3: { // Noise Riser
        const n = makeNoise(1.2);
        const f = ctx.createBiquadFilter();
        const g = ctx.createGain();
        f.type = 'bandpass';
        f.Q.value = 3;
        f.frequency.setValueAtTime(220, now);
        f.frequency.exponentialRampToValueAtTime(6000, now + 1.15);
        g.gain.setValueAtTime(0.05, now);
        g.gain.linearRampToValueAtTime(0.32, now + 1.05);
        g.gain.exponentialRampToValueAtTime(0.001, now + 1.2);
        n.connect(f);
        f.connect(g);
        g.connect(out);
        n.start(now);
        break;
      }
      case 4: { // Club Clap
        const n = makeNoise(0.22);
        const f = ctx.createBiquadFilter();
        const g = ctx.createGain();
        f.type = 'bandpass';
        f.frequency.value = 1400;
        g.gain.setValueAtTime(0.45, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
        n.connect(f);
        f.connect(g);
        g.connect(out);
        n.start(now);
        break;
      }
      case 5: { // Kick Impact
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.frequency.setValueAtTime(160, now);
        osc.frequency.exponentialRampToValueAtTime(42, now + 0.28);
        g.gain.setValueAtTime(0.65, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
        osc.connect(g);
        g.connect(out);
        osc.start(now);
        osc.stop(now + 0.31);
        break;
      }
      case 6: { // Scratch Chirp
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(240, now);
        osc.frequency.exponentialRampToValueAtTime(1100, now + 0.08);
        osc.frequency.exponentialRampToValueAtTime(260, now + 0.18);
        g.gain.setValueAtTime(0.35, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
        osc.connect(g);
        g.connect(out);
        osc.start(now);
        osc.stop(now + 0.21);
        break;
      }
      case 7: { // Siren
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(620, now);
        osc.frequency.linearRampToValueAtTime(980, now + 0.22);
        osc.frequency.linearRampToValueAtTime(620, now + 0.44);
        g.gain.setValueAtTime(0.14, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
        osc.connect(g);
        g.connect(out);
        osc.start(now);
        osc.stop(now + 0.5);
        break;
      }
    }
  }
}
