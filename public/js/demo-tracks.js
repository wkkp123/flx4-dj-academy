/**
 * FLX4 DJ Academy — Built-in Practice Groove Tracks
 * Generates 4 musical, club-ready practice tracks directly in memory so
 * beginners can immediately practice BPM matching, EQ Bass Swap, Smart Fader,
 * Camelot Harmonic Mixing, and Hot Cues without needing external files.
 */

function midiToFreq(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

/**
 * Synthesize a 16-bar stereo AudioBuffer with kick, clap/snare, hi-hats,
 * warm bassline, chord stabs, and lead synth phrase.
 */
function synthesizeGrooveTrack(audioCtx, spec) {
  const sampleRate = audioCtx.sampleRate || 44100;
  const beatsPerBar = 4;
  const totalBars = spec.bars || 16;
  const totalBeats = totalBars * beatsPerBar;
  const secPerBeat = 60 / spec.bpm;
  const duration = totalBeats * secPerBeat;
  const length = Math.floor(duration * sampleRate);

  const buffer = audioCtx.createBuffer(2, length, sampleRate);
  const left = buffer.getChannelData(0);
  const right = buffer.getChannelData(1);

  const stepSec = secPerBeat / 4; // 16th-note grid
  const totalSteps = totalBeats * 4;

  // Deterministic pseudo-random for crisp hi-hats & claps
  let seed = spec.seed || 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let step = 0; step < totalSteps; step++) {
    const bar = Math.floor(step / 16);
    const stepInBar = step % 16;
    const startSample = Math.floor(step * stepSec * sampleRate);

    // Arrangement phrasing:
    // Bars 0-3: Intro (kick + hats + subtle bass)
    // Bars 4-7: Groove (+ chords)
    // Bars 8-11: Drop / Peak (+ lead melody + full energy)
    // Bars 12-15: Outro Groove (clean mix-out phrasing!)
    const isDrop = bar >= 8 && bar < 12;
    const hasChords = bar >= 4;
    const hasLead = bar >= 8 && bar < 14;

    // 1. Kick drum
    const kickHit = spec.kickPattern[stepInBar];
    if (kickHit) {
      const kickLen = Math.floor(0.24 * sampleRate);
      for (let i = 0; i < kickLen && startSample + i < length; i++) {
        const t = i / sampleRate;
        const freq = spec.kickBaseFreq + 115 * Math.exp(-t * 36);
        const env = Math.exp(-t * 14) * kickHit;
        const click = Math.exp(-t * 220) * 0.35;
        const sample = (Math.sin(2 * Math.PI * freq * t) + click) * env * 0.58;
        left[startSample + i] += sample;
        right[startSample + i] += sample;
      }
    }

    // 2. Clap / Snare
    const snareHit = spec.snarePattern[stepInBar];
    if (snareHit && bar >= 2) {
      const snareLen = Math.floor(0.16 * sampleRate);
      for (let i = 0; i < snareLen && startSample + i < length; i++) {
        const t = i / sampleRate;
        const noise = (rand() * 2 - 1) * Math.exp(-t * 26);
        const body = Math.sin(2 * Math.PI * 190 * t) * Math.exp(-t * 34) * 0.4;
        const s = (noise * 0.75 + body) * snareHit * 0.32;
        left[startSample + i] += s * 0.96;
        right[startSample + i] += s * 1.04;
      }
    }

    // 3. Hi-hat
    const hatHit = spec.hatPattern[stepInBar];
    if (hatHit) {
      const open = hatHit > 0.75;
      const hatLen = Math.floor((open ? 0.14 : 0.045) * sampleRate);
      let prev = 0;
      for (let i = 0; i < hatLen && startSample + i < length; i++) {
        const t = i / sampleRate;
        const white = rand() * 2 - 1;
        const hp = white - prev * 0.85;
        prev = white;
        const env = Math.exp(-t * (open ? 18 : 70));
        const s = hp * env * hatHit * 0.15;
        const pan = open ? 0.18 : -0.12;
        left[startSample + i] += s * (1 - pan);
        right[startSample + i] += s * (1 + pan);
      }
    }

    // 4. Bassline
    const bassNote = spec.bassNotes[stepInBar];
    if (bassNote > 0) {
      const bassLen = Math.floor(stepSec * 1.75 * sampleRate);
      const freq = midiToFreq(bassNote);
      const bassGain = isDrop ? 0.34 : 0.27;
      for (let i = 0; i < bassLen && startSample + i < length; i++) {
        const t = i / sampleRate;
        const env = Math.min(1, t * 90) * Math.exp(-t * 5.2);
        // Warm sub + saw harmonic
        const sub = Math.sin(2 * Math.PI * freq * t);
        const harm = Math.sin(2 * Math.PI * freq * 2 * t) * 0.32 + Math.sin(2 * Math.PI * freq * 3 * t) * 0.12;
        const s = Math.tanh((sub + harm) * 1.3) * env * bassGain;
        left[startSample + i] += s;
        right[startSample + i] += s;
      }
    }

    // 5. Chord Stabs
    if (hasChords && spec.chordHits[stepInBar]) {
      const chordIdx = Math.floor(bar / 2) % spec.chords.length;
      const chord = spec.chords[chordIdx];
      const chordLen = Math.floor(stepSec * 3.5 * sampleRate);
      const gain = isDrop ? 0.13 : 0.10;
      for (let i = 0; i < chordLen && startSample + i < length; i++) {
        const t = i / sampleRate;
        const env = Math.min(1, t * 40) * Math.exp(-t * 3.8);
        let sL = 0;
        let sR = 0;
        for (let n = 0; n < chord.length; n++) {
          const f = midiToFreq(chord[n]);
          const detune = (n - 1) * 0.4;
          sL += Math.sin(2 * Math.PI * (f - detune) * t) + 0.25 * Math.sin(2 * Math.PI * 2 * f * t);
          sR += Math.sin(2 * Math.PI * (f + detune) * t) + 0.25 * Math.sin(2 * Math.PI * 2 * f * t);
        }
        left[startSample + i] += (sL / chord.length) * env * gain;
        right[startSample + i] += (sR / chord.length) * env * gain;
      }
    }

    // 6. Lead Arp / Melody during Drop
    if (hasLead && spec.leadNotes[stepInBar] > 0) {
      const leadLen = Math.floor(stepSec * 1.4 * sampleRate);
      const f = midiToFreq(spec.leadNotes[stepInBar]);
      for (let i = 0; i < leadLen && startSample + i < length; i++) {
        const t = i / sampleRate;
        const env = Math.min(1, t * 120) * Math.exp(-t * 8.5);
        const s = (Math.sin(2 * Math.PI * f * t) + 0.35 * Math.sin(2 * Math.PI * f * 2 * t)) * env * 0.14;
        const pan = (stepInBar % 4) * 0.12 - 0.18;
        left[startSample + i] += s * (1 - pan);
        right[startSample + i] += s * (1 + pan);
      }
    }
  }

  // Soft limiter to prevent clipping
  for (let i = 0; i < length; i++) {
    left[i] = Math.tanh(left[i] * 1.15) * 0.92;
    right[i] = Math.tanh(right[i] * 1.15) * 0.92;
  }

  return buffer;
}

export const DEMO_TRACK_SPECS = [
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
    // A Minor (8A) bassline
    bassNotes:    [45, 0, 0, 45,  0, 0, 48, 0,  43, 0, 0, 43,  0, 0, 40, 0],
    chordHits:    [1, 0, 0, 0,  0, 0, 1, 0,  0, 0, 0, 0,  0, 0, 1, 0],
    chords:       [[57, 60, 64, 67], [53, 57, 60, 64], [55, 59, 62, 67], [52, 55, 59, 64]],
    leadNotes:    [69, 0, 72, 0,  76, 0, 72, 0,  74, 0, 72, 0,  67, 0, 64, 0],
  },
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
    // E Minor (9A) driving bassline
    bassNotes:    [40, 0, 40, 0,  0, 43, 0, 40,  47, 0, 45, 0,  43, 0, 40, 0],
    chordHits:    [0, 0, 1, 0,  0, 0, 0, 0,  0, 0, 1, 0,  0, 0, 0, 1],
    chords:       [[52, 55, 59, 64], [55, 59, 62, 66], [57, 60, 64, 67], [59, 62, 66, 71]],
    leadNotes:    [76, 0, 79, 0,  76, 74, 71, 0,  76, 0, 83, 0,  79, 0, 76, 0],
  },
  {
    id: 'demo-solar-flare',
    title: 'Solar Flare (Peak Time Club)',
    artist: 'FLX4 Academy Studio',
    bpm: 128,
    camelot: '8B',
    energy: 9,
    mood: 'Peak Time',
    seed: 303,
    kickBaseFreq: 50,
    kickPattern:  [1, 0, 0, 0,  1, 0, 0, 0,  1, 0, 0, 0,  1, 0, 0, 0],
    snarePattern: [0, 0, 0, 0,  1, 0, 0, 0.25,  0, 0, 0, 0,  1, 0, 0, 0.4],
    hatPattern:   [0.4, 0.4, 0.95, 0.4,  0.4, 0.4, 0.95, 0.5,  0.4, 0.4, 0.95, 0.4,  0.4, 0.5, 0.95, 0.6],
    // C Major (8B) uplifting bass
    bassNotes:    [48, 0, 48, 48,  0, 0, 43, 0,  45, 0, 45, 45,  0, 0, 41, 0],
    chordHits:    [1, 0, 0, 1,  0, 0, 1, 0,  1, 0, 0, 1,  0, 0, 1, 0],
    chords:       [[60, 64, 67, 72], [55, 59, 62, 67], [57, 60, 64, 69], [53, 57, 60, 65]],
    leadNotes:    [72, 76, 79, 0,  84, 0, 79, 76,  77, 0, 76, 74,  72, 0, 79, 0],
  },
  {
    id: 'demo-velvet-cloud',
    title: 'Velvet Cloud (Chill Lo-Fi Groove)',
    artist: 'FLX4 Academy Studio',
    bpm: 96,
    camelot: '7A',
    energy: 4,
    mood: 'Chill',
    seed: 404,
    kickBaseFreq: 42,
    kickPattern:  [0.9, 0, 0, 0,  0, 0, 0, 0.6,  0, 0, 0.85, 0,  0, 0, 0, 0],
    snarePattern: [0, 0, 0, 0,  0.85, 0, 0, 0,  0, 0, 0, 0,  0.85, 0, 0, 0.3],
    hatPattern:   [0.35, 0, 0.5, 0,  0.35, 0, 0.55, 0.25,  0.35, 0, 0.5, 0,  0.35, 0, 0.6, 0.25],
    // D Minor (7A) chill bass
    bassNotes:    [38, 0, 0, 0,  0, 0, 41, 0,  45, 0, 0, 0,  0, 0, 43, 0],
    chordHits:    [1, 0, 0, 0,  0, 0, 0, 0,  1, 0, 0, 0,  0, 0, 0, 0],
    chords:       [[50, 53, 57, 60], [53, 57, 60, 64], [55, 58, 62, 65], [57, 60, 64, 67]],
    leadNotes:    [69, 0, 0, 72,  0, 0, 74, 0,  72, 0, 69, 0,  65, 0, 0, 0],
  },
];

export function generateDemoBuffer(audioCtx, spec) {
  return synthesizeGrooveTrack(audioCtx, spec);
}
