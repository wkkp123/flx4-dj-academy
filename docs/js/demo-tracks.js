/**
 * FLX4 DJ Academy — 12 Built-in Multi-Genre DJ Practice Tracks
 * Synthesizes 12 distinct, club-ready practice tracks spanning House, Techno,
 * Nu-Disco, Afro House, UK Garage, Trance, Hip-Hop/Trap, and Chill Lo-Fi
 * across compatible Camelot Wheel keys and energy levels.
 */

function midiToFreq(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

/**
 * Synthesize a full-length 96-bar (~3:00–4:00) DJ Club Extended Mix AudioBuffer.
 * Uses fast 4-bar section synthesis assembled into a real club arrangement:
 *   Intro (16) -> Groove (16) -> Drop 1 (16) -> Breakdown (8) -> Buildup (8) -> Drop 2 (16) -> Outro (16)
 */
function synthesizeGrooveTrack(audioCtx, spec) {
  const sampleRate = audioCtx.sampleRate || 44100;
  const secPerBeat = 60 / spec.bpm;
  const stepSec = secPerBeat / 4; // 16th-note grid
  const barSamples = Math.floor(4 * secPerBeat * sampleRate);
  const blockBars = 4;
  const blockSamples = barSamples * blockBars;

  // 24 blocks x 4 bars = 96 bars (~3m 06s at 124 BPM, ~4m 05s at 94 BPM)
  const arrangement = [
    'intro', 'intro', 'intro', 'intro',
    'groove', 'groove', 'groove', 'groove',
    'drop', 'drop', 'drop', 'drop',
    'breakdown', 'breakdown',
    'buildup', 'buildup',
    'drop', 'drop', 'drop', 'drop',
    'outro', 'outro', 'outro', 'outro',
  ];

  const totalLength = arrangement.length * blockSamples;
  const buffer = audioCtx.createBuffer(2, totalLength, sampleRate);
  const outL = buffer.getChannelData(0);
  const outR = buffer.getChannelData(1);

  const bassStyle = spec.bassStyle || 'warm';
  const leadStyle = spec.leadStyle || 'pluck';
  const swing = spec.swing || 0;

  let seed = spec.seed || 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  const renderSectionBlock = (sectionName) => {
    const left = new Float32Array(blockSamples);
    const right = new Float32Array(blockSamples);
    const totalSteps = blockBars * 16;

    const hasKick = sectionName !== 'breakdown';
    const hasSnare = sectionName !== 'intro' && sectionName !== 'breakdown';
    const hasBass = sectionName !== 'breakdown';
    const hasChords = sectionName !== 'intro';
    const hasLead = sectionName === 'drop' || sectionName === 'breakdown' || sectionName === 'buildup';
    const isDrop = sectionName === 'drop';
    const isBuildup = sectionName === 'buildup';
    const isOutro = sectionName === 'outro';

    for (let step = 0; step < totalSteps; step++) {
      const bar = Math.floor(step / 16);
      const stepInBar = step % 16;
      const swingOffset = (stepInBar % 2 === 1) ? swing * stepSec : 0;
      const startSample = Math.floor((step * stepSec + swingOffset) * sampleRate);

      // 1. Kick drum
      const kickHit = hasKick ? spec.kickPattern[stepInBar] : 0;
      if (kickHit) {
        const is808 = bassStyle === '808';
        const kickLen = Math.floor((is808 ? 0.40 : 0.23) * sampleRate);
        const kickScale = isBuildup ? 0.42 : isOutro ? 0.52 : 0.58;
        for (let i = 0; i < kickLen && startSample + i < blockSamples; i++) {
          const t = i / sampleRate;
          const freq = spec.kickBaseFreq + (is808 ? 85 : 118) * Math.exp(-t * (is808 ? 24 : 36));
          const env = Math.exp(-t * (is808 ? 6.5 : 14)) * kickHit;
          const click = Math.exp(-t * 220) * (is808 ? 0.22 : 0.36);
          const sample = (Math.sin(2 * Math.PI * freq * t) + click) * env * kickScale;
          left[startSample + i] += sample;
          right[startSample + i] += sample;
        }
      }

      // 2. Clap / Snare (+ accelerating snare roll during Buildup!)
      let snareHit = hasSnare ? spec.snarePattern[stepInBar] : 0;
      if (isBuildup) {
        if (bar >= 2 && stepInBar % 2 === 0) snareHit = 0.55 + bar * 0.12;
        else if (bar < 2 && stepInBar % 4 === 0) snareHit = 0.65;
      }
      if (snareHit) {
        const snareLen = Math.floor(0.15 * sampleRate);
        for (let i = 0; i < snareLen && startSample + i < blockSamples; i++) {
          const t = i / sampleRate;
          const noise = (rand() * 2 - 1) * Math.exp(-t * 26);
          const body = Math.sin(2 * Math.PI * 195 * t) * Math.exp(-t * 34) * 0.4;
          const s = (noise * 0.75 + body) * snareHit * 0.31;
          left[startSample + i] += s * 0.96;
          right[startSample + i] += s * 1.04;
        }
      }

      // 3. Hi-hat / Percussion
      const hatHit = spec.hatPattern[stepInBar];
      if (hatHit) {
        const open = hatHit > 0.78;
        const hatLen = Math.floor((open ? 0.13 : 0.04) * sampleRate);
        const hatScale = sectionName === 'breakdown' ? 0.08 : 0.15;
        let prev = 0;
        for (let i = 0; i < hatLen && startSample + i < blockSamples; i++) {
          const t = i / sampleRate;
          const white = rand() * 2 - 1;
          const hp = white - prev * 0.85;
          prev = white;
          const env = Math.exp(-t * (open ? 18 : 72));
          const s = hp * env * hatHit * hatScale;
          const pan = open ? 0.18 : -0.12;
          left[startSample + i] += s * (1 - pan);
          right[startSample + i] += s * (1 + pan);
        }
      }

      // 4. Bassline
      const bassNote = hasBass ? spec.bassNotes[stepInBar] : 0;
      if (bassNote > 0) {
        const bassLen = Math.floor(stepSec * (bassStyle === '808' ? 2.5 : 1.7) * sampleRate);
        const freq = midiToFreq(bassNote);
        const bassGain = isDrop ? 0.35 : sectionName === 'intro' ? 0.18 : isOutro ? 0.24 : 0.28;
        for (let i = 0; i < bassLen && startSample + i < blockSamples; i++) {
          const t = i / sampleRate;
          const decay = bassStyle === '808' ? 2.8 : bassStyle === 'funk' ? 7.5 : 5.2;
          const env = Math.min(1, t * 90) * Math.exp(-t * decay);
          let raw;
          if (bassStyle === 'acid') {
            const sweep = 1 + 2.8 * Math.exp(-t * 14);
            raw = Math.sin(2 * Math.PI * freq * t) + 0.5 * Math.sin(2 * Math.PI * freq * 2 * t * sweep) + 0.28 * Math.sin(2 * Math.PI * freq * 3 * t);
          } else if (bassStyle === 'funk') {
            raw = Math.sin(2 * Math.PI * freq * t) + 0.45 * Math.sin(2 * Math.PI * freq * 2 * t) + 0.25 * Math.sin(2 * Math.PI * freq * 4 * t);
          } else if (bassStyle === '808') {
            raw = Math.sin(2 * Math.PI * freq * t) * 1.15 + 0.18 * Math.sin(2 * Math.PI * freq * 2 * t);
          } else {
            raw = Math.sin(2 * Math.PI * freq * t) + 0.32 * Math.sin(2 * Math.PI * freq * 2 * t) + 0.12 * Math.sin(2 * Math.PI * freq * 3 * t);
          }
          const s = Math.tanh(raw * (bassStyle === 'acid' ? 1.8 : 1.3)) * env * bassGain;
          left[startSample + i] += s;
          right[startSample + i] += s;
        }
      }

      // 5. Chord Stabs / Pads
      if (hasChords && spec.chordHits[stepInBar]) {
        const chordIdx = bar % spec.chords.length;
        const chord = spec.chords[chordIdx];
        const chordLen = Math.floor(stepSec * (sectionName === 'breakdown' ? 5.5 : 3.4) * sampleRate);
        const gain = isDrop ? 0.13 : sectionName === 'breakdown' ? 0.16 : isOutro ? 0.07 : 0.10;
        for (let i = 0; i < chordLen && startSample + i < blockSamples; i++) {
          const t = i / sampleRate;
          const env = Math.min(1, t * 40) * Math.exp(-t * (sectionName === 'breakdown' ? 2.2 : 3.8));
          let sL = 0;
          let sR = 0;
          for (let n = 0; n < chord.length; n++) {
            const f = midiToFreq(chord[n]);
            const detune = (n - 1) * 0.45;
            sL += Math.sin(2 * Math.PI * (f - detune) * t) + 0.25 * Math.sin(2 * Math.PI * 2 * f * t);
            sR += Math.sin(2 * Math.PI * (f + detune) * t) + 0.25 * Math.sin(2 * Math.PI * 2 * f * t);
          }
          left[startSample + i] += (sL / chord.length) * env * gain;
          right[startSample + i] += (sR / chord.length) * env * gain;
        }
      }

      // 6. Lead Arp / Melody
      if (hasLead && spec.leadNotes[stepInBar] > 0) {
        const leadLen = Math.floor(stepSec * (leadStyle === 'bell' ? 2.1 : 1.35) * sampleRate);
        const f = midiToFreq(spec.leadNotes[stepInBar]);
        const leadGain = isDrop ? 0.14 : 0.10;
        for (let i = 0; i < leadLen && startSample + i < blockSamples; i++) {
          const t = i / sampleRate;
          const decay = leadStyle === 'bell' ? 4.8 : leadStyle === 'saw' ? 6.5 : 8.5;
          const env = Math.min(1, t * 120) * Math.exp(-t * decay);
          let wave;
          if (leadStyle === 'saw') {
            wave = Math.sin(2 * Math.PI * f * t) + 0.45 * Math.sin(2 * Math.PI * f * 2 * t) + 0.28 * Math.sin(2 * Math.PI * f * 3 * t);
          } else if (leadStyle === 'bell') {
            wave = Math.sin(2 * Math.PI * f * t) + 0.3 * Math.sin(2 * Math.PI * f * 2.756 * t) * Math.exp(-t * 9);
          } else {
            wave = Math.sin(2 * Math.PI * f * t) + 0.35 * Math.sin(2 * Math.PI * f * 2 * t);
          }
          const s = wave * env * leadGain;
          const pan = (stepInBar % 4) * 0.12 - 0.18;
          left[startSample + i] += s * (1 - pan);
          right[startSample + i] += s * (1 + pan);
        }
      }
    }

    // Soft limiter per block
    for (let i = 0; i < blockSamples; i++) {
      left[i] = Math.tanh(left[i] * 1.15) * 0.92;
      right[i] = Math.tanh(right[i] * 1.15) * 0.92;
    }
    return { left, right };
  };

  // Pre-render the 6 distinct arrangement sections once, then assemble into 96 bars!
  const cache = {};
  for (const name of ['intro', 'groove', 'drop', 'breakdown', 'buildup', 'outro']) {
    cache[name] = renderSectionBlock(name);
  }

  for (let b = 0; b < arrangement.length; b++) {
    const sec = cache[arrangement[b]];
    const offset = b * blockSamples;
    outL.set(sec.left, offset);
    outR.set(sec.right, offset);
  }

  return buffer;
}

export const DEMO_TRACK_SPECS = [
  // 1. Deep House (124 BPM, 8A)
  {
    id: 'demo-midnight-pulse',
    title: 'Midnight Pulse (Deep House)',
    artist: 'FLX4 Academy Studio',
    bpm: 124,
    camelot: '8A',
    energy: 6,
    mood: 'Deep / Groovy',
    seed: 101,
    kickBaseFreq: 46,
    kickPattern:  [1, 0, 0, 0,  1, 0, 0, 0,  1, 0, 0, 0,  1, 0, 0, 0],
    snarePattern: [0, 0, 0, 0,  0.9, 0, 0, 0,  0, 0, 0, 0,  0.9, 0, 0, 0],
    hatPattern:   [0, 0, 0.85, 0,  0, 0, 0.85, 0,  0, 0, 0.85, 0,  0, 0.4, 0.85, 0.35],
    bassNotes:    [45, 0, 0, 45,  0, 0, 48, 0,  43, 0, 0, 43,  0, 0, 40, 0],
    chordHits:    [1, 0, 0, 0,  0, 0, 1, 0,  0, 0, 0, 0,  0, 0, 1, 0],
    chords:       [[57, 60, 64, 67], [53, 57, 60, 64], [55, 59, 62, 67], [52, 55, 59, 64]],
    leadNotes:    [69, 0, 72, 0,  76, 0, 72, 0,  74, 0, 72, 0,  67, 0, 64, 0],
  },
  // 2. Tech House (126 BPM, 9A)
  {
    id: 'demo-neon-horizon',
    title: 'Neon Horizon (Tech House)',
    artist: 'FLX4 Academy Studio',
    bpm: 126,
    camelot: '9A',
    energy: 8,
    mood: 'Upbeat Club',
    seed: 202,
    kickBaseFreq: 48,
    kickPattern:  [1, 0, 0, 0,  1, 0, 0, 0,  1, 0, 0, 0,  1, 0, 0, 0.3],
    snarePattern: [0, 0, 0, 0,  1, 0, 0, 0,  0, 0, 0, 0,  1, 0, 0.35, 0],
    hatPattern:   [0.3, 0.3, 0.9, 0.3,  0.3, 0.3, 0.9, 0.4,  0.3, 0.3, 0.9, 0.3,  0.3, 0.4, 0.9, 0.5],
    bassNotes:    [40, 0, 40, 0,  0, 43, 0, 40,  47, 0, 45, 0,  43, 0, 40, 0],
    chordHits:    [0, 0, 1, 0,  0, 0, 0, 0,  0, 0, 1, 0,  0, 0, 0, 1],
    chords:       [[52, 55, 59, 64], [55, 59, 62, 66], [57, 60, 64, 67], [59, 62, 66, 71]],
    leadNotes:    [76, 0, 79, 0,  76, 74, 71, 0,  76, 0, 83, 0,  79, 0, 76, 0],
  },
  // 3. Peak Time Club (128 BPM, 8B)
  {
    id: 'demo-solar-flare',
    title: 'Solar Flare (Peak Time Club)',
    artist: 'FLX4 Academy Studio',
    bpm: 128,
    camelot: '8B',
    energy: 9,
    mood: 'Peak Time',
    leadStyle: 'saw',
    seed: 303,
    kickBaseFreq: 50,
    kickPattern:  [1, 0, 0, 0,  1, 0, 0, 0,  1, 0, 0, 0,  1, 0, 0, 0],
    snarePattern: [0, 0, 0, 0,  1, 0, 0, 0.25,  0, 0, 0, 0,  1, 0, 0, 0.4],
    hatPattern:   [0.4, 0.4, 0.95, 0.4,  0.4, 0.4, 0.95, 0.5,  0.4, 0.4, 0.95, 0.4,  0.4, 0.5, 0.95, 0.6],
    bassNotes:    [48, 0, 48, 48,  0, 0, 43, 0,  45, 0, 45, 45,  0, 0, 41, 0],
    chordHits:    [1, 0, 0, 1,  0, 0, 1, 0,  1, 0, 0, 1,  0, 0, 1, 0],
    chords:       [[60, 64, 67, 72], [55, 59, 62, 67], [57, 60, 64, 69], [53, 57, 60, 65]],
    leadNotes:    [72, 76, 79, 0,  84, 0, 79, 76,  77, 0, 76, 74,  72, 0, 79, 0],
  },
  // 4. Chill Lo-Fi Groove (96 BPM, 7A)
  {
    id: 'demo-velvet-cloud',
    title: 'Velvet Cloud (Chill Lo-Fi Groove)',
    artist: 'FLX4 Academy Studio',
    bpm: 96,
    camelot: '7A',
    energy: 4,
    mood: 'Chill',
    leadStyle: 'bell',
    swing: 0.14,
    seed: 404,
    kickBaseFreq: 42,
    kickPattern:  [0.9, 0, 0, 0,  0, 0, 0, 0.6,  0, 0, 0.85, 0,  0, 0, 0, 0],
    snarePattern: [0, 0, 0, 0,  0.85, 0, 0, 0,  0, 0, 0, 0,  0.85, 0, 0, 0.3],
    hatPattern:   [0.35, 0, 0.5, 0,  0.35, 0, 0.55, 0.25,  0.35, 0, 0.5, 0,  0.35, 0, 0.6, 0.25],
    bassNotes:    [38, 0, 0, 0,  0, 0, 41, 0,  45, 0, 0, 0,  0, 0, 43, 0],
    chordHits:    [1, 0, 0, 0,  0, 0, 0, 0,  1, 0, 0, 0,  0, 0, 0, 0],
    chords:       [[50, 53, 57, 60], [53, 57, 60, 64], [55, 58, 62, 65], [57, 60, 64, 67]],
    leadNotes:    [69, 0, 0, 72,  0, 0, 74, 0,  72, 0, 69, 0,  65, 0, 0, 0],
  },
  // 5. Nu-Disco / Funky House (122 BPM, 8A — harmonic match with Midnight Pulse!)
  {
    id: 'demo-seoul-disco',
    title: 'Seoul Disco Nights (Nu-Disco)',
    artist: 'Funky Groove Lab',
    bpm: 122,
    camelot: '8A',
    energy: 7,
    mood: 'Upbeat Club',
    bassStyle: 'funk',
    leadStyle: 'bell',
    swing: 0.08,
    seed: 505,
    kickBaseFreq: 47,
    kickPattern:  [1, 0, 0, 0,  1, 0, 0, 0,  1, 0, 0, 0,  1, 0, 0, 0],
    snarePattern: [0, 0, 0, 0,  1, 0, 0, 0,  0, 0, 0, 0,  1, 0, 0, 0.3],
    hatPattern:   [0.35, 0.3, 0.9, 0.35,  0.35, 0.3, 0.9, 0.4,  0.35, 0.3, 0.9, 0.35,  0.35, 0.4, 0.9, 0.45],
    bassNotes:    [45, 0, 57, 0,  45, 48, 50, 0,  52, 0, 48, 0,  43, 45, 48, 0],
    chordHits:    [0, 0, 1, 0,  0, 1, 0, 0,  0, 0, 1, 0,  0, 0, 1, 0],
    chords:       [[57, 60, 64, 67], [55, 59, 62, 67], [53, 57, 60, 64], [52, 55, 59, 64]],
    leadNotes:    [76, 0, 79, 81,  0, 79, 76, 0,  72, 0, 76, 79,  0, 76, 72, 0],
  },
  // 6. Acid Techno (132 BPM, 9A — high energy peak match!)
  {
    id: 'demo-acid-basement',
    title: 'Acid Basement (Acid Techno)',
    artist: 'Berlin 303',
    bpm: 132,
    camelot: '9A',
    energy: 10,
    mood: 'Peak Time',
    bassStyle: 'acid',
    leadStyle: 'saw',
    seed: 606,
    kickBaseFreq: 52,
    kickPattern:  [1, 0, 0, 0,  1, 0, 0, 0,  1, 0, 0, 0,  1, 0, 0.35, 0],
    snarePattern: [0, 0, 0, 0,  0.9, 0, 0, 0.3,  0, 0, 0, 0,  0.9, 0, 0.35, 0],
    hatPattern:   [0.45, 0.4, 0.95, 0.45,  0.45, 0.4, 0.95, 0.5,  0.45, 0.4, 0.95, 0.45,  0.45, 0.5, 0.95, 0.6],
    bassNotes:    [40, 40, 52, 40,  43, 40, 47, 40,  40, 45, 52, 40,  43, 47, 50, 40],
    chordHits:    [1, 0, 0, 0,  0, 0, 1, 0,  0, 0, 0, 0,  1, 0, 0, 0],
    chords:       [[52, 59, 64], [55, 62, 67], [57, 64, 69], [54, 59, 66]],
    leadNotes:    [64, 67, 71, 76,  71, 67, 64, 0,  64, 71, 76, 79,  76, 71, 67, 0],
  },
  // 7. Melodic House (123 BPM, 7A — smooth deep transition)
  {
    id: 'demo-sunset-blvd',
    title: 'Sunset Boulevard (Melodic House)',
    artist: 'Anjuna Waves',
    bpm: 123,
    camelot: '7A',
    energy: 5,
    mood: 'Deep / Groovy',
    leadStyle: 'bell',
    seed: 707,
    kickBaseFreq: 45,
    kickPattern:  [1, 0, 0, 0,  1, 0, 0, 0,  1, 0, 0, 0,  1, 0, 0, 0],
    snarePattern: [0, 0, 0, 0,  0.8, 0, 0, 0,  0, 0, 0, 0,  0.8, 0, 0, 0],
    hatPattern:   [0, 0, 0.75, 0.25,  0, 0, 0.75, 0.25,  0, 0, 0.75, 0.25,  0, 0.3, 0.75, 0.3],
    bassNotes:    [38, 0, 0, 38,  0, 0, 45, 0,  41, 0, 0, 41,  0, 0, 43, 0],
    chordHits:    [1, 0, 0, 0,  0, 0, 0, 0,  1, 0, 0, 1,  0, 0, 0, 0],
    chords:       [[50, 53, 57, 62], [53, 57, 60, 65], [55, 58, 62, 67], [57, 60, 64, 69]],
    leadNotes:    [74, 0, 77, 0,  81, 0, 77, 74,  72, 0, 77, 0,  76, 0, 72, 0],
  },
  // 8. Hip-Hop / 808 Trap (94 BPM, 8A — great for Smart Fader BPM jump!)
  {
    id: 'demo-tokyo-808',
    title: 'Tokyo Drift 808 (Hip-Hop Trap)',
    artist: '808 Syndicate',
    bpm: 94,
    camelot: '8A',
    energy: 7,
    mood: 'Heavy Bass',
    bassStyle: '808',
    leadStyle: 'bell',
    seed: 808,
    kickBaseFreq: 38,
    kickPattern:  [1, 0, 0, 0,  0, 0, 0, 0.85,  0, 0, 1, 0,  0, 0, 0.7, 0],
    snarePattern: [0, 0, 0, 0,  1, 0, 0, 0,  0, 0, 0, 0,  1, 0, 0, 0],
    hatPattern:   [0.4, 0.4, 0.5, 0.4,  0.4, 0.6, 0.7, 0.6,  0.4, 0.4, 0.5, 0.4,  0.4, 0.7, 0.8, 0.7],
    bassNotes:    [33, 0, 0, 0,  0, 0, 0, 33,  0, 0, 36, 0,  0, 0, 31, 0],
    chordHits:    [1, 0, 0, 0,  0, 0, 0, 0,  0, 0, 1, 0,  0, 0, 0, 0],
    chords:       [[57, 60, 64], [53, 57, 60], [52, 55, 59], [57, 60, 64]],
    leadNotes:    [81, 0, 79, 76,  0, 0, 72, 0,  76, 0, 79, 0,  76, 0, 72, 0],
  },
  // 9. UK Garage / Bassline (130 BPM, 10A)
  {
    id: 'demo-london-bounce',
    title: 'London Bounce (UK Garage)',
    artist: '2-Step Collective',
    bpm: 130,
    camelot: '10A',
    energy: 8,
    mood: 'Heavy Bass',
    bassStyle: 'warm',
    swing: 0.16,
    seed: 909,
    kickBaseFreq: 48,
    kickPattern:  [1, 0, 0, 0,  0, 0, 0.85, 0,  0, 0, 1, 0,  0, 0, 0, 0.7],
    snarePattern: [0, 0, 0, 0,  1, 0, 0, 0,  0, 0, 0, 0,  1, 0, 0, 0],
    hatPattern:   [0, 0.4, 0.9, 0.3,  0, 0.4, 0.9, 0.4,  0, 0.4, 0.9, 0.3,  0, 0.4, 0.9, 0.5],
    bassNotes:    [47, 0, 0, 47,  0, 0, 50, 0,  0, 45, 47, 0,  42, 0, 45, 0],
    chordHits:    [0, 0, 1, 0,  0, 0, 0, 1,  0, 0, 1, 0,  0, 1, 0, 0],
    chords:       [[59, 62, 66, 69], [55, 59, 62, 66], [57, 61, 64, 69], [54, 57, 61, 64]],
    leadNotes:    [71, 0, 74, 0,  78, 0, 74, 0,  76, 0, 74, 71,  69, 0, 71, 0],
  },
  // 10. Afro House / Organic Groove (120 BPM, 8B)
  {
    id: 'demo-ibiza-dawn',
    title: 'Ibiza Dawn (Afro House)',
    artist: 'Sol & Rhythm',
    bpm: 120,
    camelot: '8B',
    energy: 6,
    mood: 'Deep / Groovy',
    leadStyle: 'bell',
    swing: 0.06,
    seed: 1010,
    kickBaseFreq: 44,
    kickPattern:  [1, 0, 0, 0,  1, 0, 0, 0,  1, 0, 0, 0,  1, 0, 0, 0],
    snarePattern: [0, 0, 0, 0.5,  0, 0, 0.6, 0,  0, 0, 0, 0.5,  0, 0, 0.7, 0],
    hatPattern:   [0.35, 0.5, 0.7, 0.3,  0.35, 0.5, 0.7, 0.4,  0.35, 0.5, 0.7, 0.3,  0.35, 0.6, 0.75, 0.4],
    bassNotes:    [48, 0, 0, 48,  0, 0, 43, 0,  45, 0, 0, 48,  0, 0, 43, 0],
    chordHits:    [1, 0, 0, 1,  0, 0, 1, 0,  0, 0, 1, 0,  0, 1, 0, 0],
    chords:       [[60, 64, 67, 71], [57, 60, 64, 67], [53, 57, 60, 64], [55, 59, 62, 67]],
    leadNotes:    [72, 0, 76, 0,  79, 76, 72, 0,  74, 0, 79, 0,  76, 74, 72, 0],
  },
  // 11. Hard Trance / Big Room (136 BPM, 10A)
  {
    id: 'demo-cyber-rave',
    title: 'Cyber Rave (Hard Trance)',
    artist: 'Hypernova',
    bpm: 136,
    camelot: '10A',
    energy: 10,
    mood: 'Peak Time',
    bassStyle: 'acid',
    leadStyle: 'saw',
    seed: 1111,
    kickBaseFreq: 54,
    kickPattern:  [1, 0, 0, 0,  1, 0, 0, 0,  1, 0, 0, 0,  1, 0, 0, 0],
    snarePattern: [0, 0, 0, 0,  1, 0, 0, 0,  0, 0, 0, 0,  1, 0, 0, 0.5],
    hatPattern:   [0.4, 0.5, 0.95, 0.5,  0.4, 0.5, 0.95, 0.5,  0.4, 0.5, 0.95, 0.5,  0.4, 0.5, 0.95, 0.6],
    bassNotes:    [0, 47, 47, 47,  0, 47, 47, 47,  0, 43, 43, 43,  0, 45, 45, 45],
    chordHits:    [1, 0, 1, 0,  0, 0, 1, 0,  1, 0, 1, 0,  0, 0, 1, 0],
    chords:       [[59, 62, 66, 71], [55, 59, 62, 67], [57, 61, 64, 69], [54, 57, 61, 66]],
    leadNotes:    [71, 74, 78, 83,  78, 74, 78, 83,  79, 74, 79, 83,  81, 76, 81, 85],
  },
  // 12. Downtempo / R&B Chill (92 BPM, 7B — cool down set closer!)
  {
    id: 'demo-cafe-rain',
    title: 'Cafe Rain (Downtempo R&B)',
    artist: 'Late Night Tape',
    bpm: 92,
    camelot: '7B',
    energy: 3,
    mood: 'Chill',
    leadStyle: 'bell',
    swing: 0.15,
    seed: 1212,
    kickBaseFreq: 40,
    kickPattern:  [0.85, 0, 0, 0,  0, 0, 0, 0.55,  0, 0, 0.8, 0,  0, 0, 0, 0],
    snarePattern: [0, 0, 0, 0,  0.75, 0, 0, 0,  0, 0, 0, 0,  0.75, 0, 0, 0],
    hatPattern:   [0.25, 0, 0.45, 0,  0.25, 0, 0.45, 0.2,  0.25, 0, 0.45, 0,  0.25, 0, 0.5, 0.2],
    bassNotes:    [41, 0, 0, 0,  0, 0, 45, 0,  43, 0, 0, 0,  0, 0, 48, 0],
    chordHits:    [1, 0, 0, 0,  0, 0, 0, 0,  1, 0, 0, 0,  0, 0, 0, 0],
    chords:       [[53, 57, 60, 64], [57, 60, 64, 67], [55, 58, 62, 65], [60, 64, 67, 70]],
    leadNotes:    [69, 0, 0, 72,  0, 74, 0, 0,  72, 0, 0, 69,  0, 65, 0, 0],
  },
  // 13. K-POP Girl Crush / Jersey Bounce (128 BPM, 8A)
  {
    id: 'demo-kpop-pink',
    title: 'Pink Horizon (K-POP Jersey Bounce)',
    artist: 'K-Wave Studio',
    bpm: 128,
    camelot: '8A',
    energy: 8,
    mood: 'K-POP Dance',
    bassStyle: '808',
    leadStyle: 'saw',
    seed: 1313,
    kickBaseFreq: 48,
    // Iconic K-POP / Jersey Club bounce kick pattern!
    kickPattern:  [1, 0, 0, 0,  1, 0, 0, 0,  1, 0, 0, 0.9,  0, 0, 0.9, 0],
    snarePattern: [0, 0, 0, 0,  1, 0, 0, 0,  0, 0, 0, 0,  1, 0, 0, 0.4],
    hatPattern:   [0.35, 0.35, 0.9, 0.35,  0.35, 0.35, 0.9, 0.45,  0.35, 0.35, 0.9, 0.35,  0.35, 0.5, 0.9, 0.5],
    bassNotes:    [45, 0, 0, 45,  0, 0, 48, 0,  43, 0, 45, 0,  48, 0, 52, 0],
    chordHits:    [1, 0, 0, 1,  0, 0, 1, 0,  1, 0, 0, 1,  0, 0, 1, 0],
    chords:       [[57, 60, 64, 69], [53, 57, 60, 65], [55, 59, 62, 67], [52, 55, 59, 64]],
    leadNotes:    [81, 0, 79, 76,  81, 0, 84, 0,  79, 0, 76, 74,  76, 0, 72, 0],
  },
  // 14. K-POP Y2K 2-Step / Dreamy Pop (130 BPM, 9A — harmonic +1 with Pink Horizon!)
  {
    id: 'demo-kpop-starlight',
    title: 'Starlight Pop (K-POP Y2K 2-Step)',
    artist: 'K-Wave Studio',
    bpm: 130,
    camelot: '9A',
    energy: 7,
    mood: 'K-POP Y2K',
    bassStyle: 'warm',
    leadStyle: 'bell',
    swing: 0.12,
    seed: 1414,
    kickBaseFreq: 46,
    kickPattern:  [1, 0, 0, 0,  0, 0, 0.85, 0,  0, 0, 1, 0,  0, 0, 0, 0.65],
    snarePattern: [0, 0, 0, 0,  0.95, 0, 0, 0,  0, 0, 0, 0,  0.95, 0, 0, 0],
    hatPattern:   [0.3, 0.45, 0.85, 0.3,  0.3, 0.45, 0.85, 0.4,  0.3, 0.45, 0.85, 0.3,  0.3, 0.45, 0.85, 0.45],
    bassNotes:    [40, 0, 0, 40,  0, 0, 47, 0,  43, 0, 0, 45,  0, 0, 40, 0],
    chordHits:    [1, 0, 0, 0,  0, 0, 1, 0,  0, 0, 1, 0,  0, 0, 1, 0],
    chords:       [[52, 55, 59, 62], [55, 59, 62, 66], [57, 60, 64, 67], [59, 62, 66, 71]],
    leadNotes:    [76, 0, 79, 83,  0, 79, 76, 0,  74, 0, 79, 81,  0, 76, 74, 0],
  },
  // 15. K-POP Boy Group / EDM Festival Drop (126 BPM, 8B — relative major with 8A!)
  {
    id: 'demo-kpop-seoulfire',
    title: 'Seoul Fire (K-POP EDM Drop)',
    artist: 'K-Wave Studio',
    bpm: 126,
    camelot: '8B',
    energy: 9,
    mood: 'K-POP Peak',
    bassStyle: 'acid',
    leadStyle: 'saw',
    seed: 1515,
    kickBaseFreq: 51,
    kickPattern:  [1, 0, 0, 0,  1, 0, 0, 0,  1, 0, 0, 0,  1, 0, 0, 0],
    snarePattern: [0, 0, 0, 0,  1, 0, 0, 0.35,  0, 0, 0, 0,  1, 0, 0.35, 0.45],
    hatPattern:   [0.4, 0.4, 0.95, 0.4,  0.4, 0.4, 0.95, 0.5,  0.4, 0.4, 0.95, 0.4,  0.4, 0.5, 0.95, 0.6],
    bassNotes:    [48, 0, 48, 55,  0, 48, 43, 0,  45, 0, 45, 52,  0, 45, 41, 0],
    chordHits:    [1, 0, 1, 0,  0, 0, 1, 0,  1, 0, 1, 0,  0, 0, 1, 0],
    chords:       [[60, 64, 67, 72], [55, 59, 62, 67], [57, 60, 64, 69], [53, 57, 60, 65]],
    leadNotes:    [84, 84, 79, 76,  79, 0, 84, 0,  81, 81, 79, 76,  74, 0, 79, 0],
  },
  // 16. K-POP Retro Synth-Pop (118 BPM, 7A — great for BPM jump & cool groove!)
  {
    id: 'demo-kpop-gangnam',
    title: 'Midnight Gangnam (K-POP Synth-Pop)',
    artist: 'K-Wave Studio',
    bpm: 118,
    camelot: '7A',
    energy: 6,
    mood: 'K-POP Synth',
    bassStyle: 'funk',
    leadStyle: 'bell',
    swing: 0.05,
    seed: 1616,
    kickBaseFreq: 45,
    kickPattern:  [1, 0, 0, 0,  1, 0, 0, 0,  1, 0, 0, 0,  1, 0, 0, 0],
    snarePattern: [0, 0, 0, 0,  1, 0, 0, 0,  0, 0, 0, 0,  1, 0, 0, 0.25],
    hatPattern:   [0.3, 0.3, 0.85, 0.3,  0.3, 0.3, 0.85, 0.35,  0.3, 0.3, 0.85, 0.3,  0.3, 0.35, 0.85, 0.4],
    bassNotes:    [38, 0, 50, 0,  38, 41, 45, 0,  41, 0, 53, 0,  43, 45, 48, 0],
    chordHits:    [1, 0, 0, 1,  0, 0, 1, 0,  0, 0, 1, 0,  0, 0, 1, 0],
    chords:       [[50, 53, 57, 62], [53, 57, 60, 65], [55, 58, 62, 67], [57, 60, 64, 69]],
    leadNotes:    [74, 0, 77, 81,  0, 77, 74, 0,  72, 0, 74, 77,  0, 76, 72, 0],
  },
];

export function generateDemoBuffer(audioCtx, spec) {
  return synthesizeGrooveTrack(audioCtx, spec);
}
