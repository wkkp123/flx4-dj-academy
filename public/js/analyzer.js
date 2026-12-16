/**
 * FLX4 DJ Academy — DSP Track Analyzer & Harmonic Next-Track Recommender
 * Computes:
 * 1. 3-Band Colored Waveform (Low / Mid / High energy per slice)
 * 2. BPM & Beat Grid (first downbeat offset + beat positions)
 * 3. Musical Key & Camelot Wheel Code (e.g. 8A, 9A, 8B)
 * 4. Energy Level (1-10) & Mood Tag
 * 5. Smart Next-Track Match Score & Coaching Reasons
 */

// Camelot Wheel mapping for 12 pitch classes (C=0 .. B=11)
const MAJOR_CAMELOT = [
  { key: 'C Maj', camelot: '8B', num: 8, letter: 'B' },
  { key: 'Db Maj', camelot: '3B', num: 3, letter: 'B' },
  { key: 'D Maj', camelot: '10B', num: 10, letter: 'B' },
  { key: 'Eb Maj', camelot: '5B', num: 5, letter: 'B' },
  { key: 'E Maj', camelot: '12B', num: 12, letter: 'B' },
  { key: 'F Maj', camelot: '7B', num: 7, letter: 'B' },
  { key: 'F# Maj', camelot: '2B', num: 2, letter: 'B' },
  { key: 'G Maj', camelot: '9B', num: 9, letter: 'B' },
  { key: 'Ab Maj', camelot: '4B', num: 4, letter: 'B' },
  { key: 'A Maj', camelot: '11B', num: 11, letter: 'B' },
  { key: 'Bb Maj', camelot: '6B', num: 6, letter: 'B' },
  { key: 'B Maj', camelot: '1B', num: 1, letter: 'B' },
];

const MINOR_CAMELOT = [
  { key: 'C Min', camelot: '5A', num: 5, letter: 'A' },
  { key: 'C# Min', camelot: '12A', num: 12, letter: 'A' },
  { key: 'D Min', camelot: '7A', num: 7, letter: 'A' },
  { key: 'Eb Min', camelot: '2A', num: 2, letter: 'A' },
  { key: 'E Min', camelot: '9A', num: 9, letter: 'A' },
  { key: 'F Min', camelot: '4A', num: 4, letter: 'A' },
  { key: 'F# Min', camelot: '11A', num: 11, letter: 'A' },
  { key: 'G Min', camelot: '6A', num: 6, letter: 'A' },
  { key: 'Ab Min', camelot: '1A', num: 1, letter: 'A' },
  { key: 'A Min', camelot: '8A', num: 8, letter: 'A' },
  { key: 'Bb Min', camelot: '3A', num: 3, letter: 'A' },
  { key: 'B Min', camelot: '10A', num: 10, letter: 'A' },
];

// Krumhansl-Schmuckler key profiles
const MAJOR_PROFILE = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88];
const MINOR_PROFILE = [6.33, 2.68, 3.52, 5.38, 2.60, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17];

export function parseCamelot(code) {
  if (!code) return null;
  const m = String(code).match(/^(\d{1,2})([AB])$/i);
  if (!m) return null;
  return { num: parseInt(m[1], 10), letter: m[2].toUpperCase() };
}

/**
 * Analyze an AudioBuffer into waveform, BPM, beatGrid, key/Camelot, energy & mood.
 */
export function analyzeAudioBuffer(audioBuffer, hints = {}) {
  const sampleRate = audioBuffer.sampleRate;
  const length = audioBuffer.length;
  const duration = audioBuffer.duration;
  const numChannels = audioBuffer.numberOfChannels;

  // Mixdown to mono Float32Array
  const mono = new Float32Array(length);
  const ch0 = audioBuffer.getChannelData(0);
  if (numChannels > 1) {
    const ch1 = audioBuffer.getChannelData(1);
    for (let i = 0; i < length; i++) {
      mono[i] = (ch0[i] + ch1[i]) * 0.5;
    }
  } else {
    mono.set(ch0);
  }

  // 1. 3-Band Colored Waveform (1200 slices for detailed scrolling + overview)
  const numSlices = 1200;
  const samplesPerSlice = Math.max(1, Math.floor(length / numSlices));
  const waveform = {
    low: new Float32Array(numSlices),
    mid: new Float32Array(numSlices),
    high: new Float32Array(numSlices),
    peak: new Float32Array(numSlices),
  };

  // Fast 1-pole IIR crossover filters (~250Hz and ~2500Hz)
  const lpAlphaLow = 1 - Math.exp((-2 * Math.PI * 250) / sampleRate);
  const lpAlphaMid = 1 - Math.exp((-2 * Math.PI * 2500) / sampleRate);
  let lpLow = 0;
  let lpMid = 0;

  let totalSq = 0;
  let totalLowSq = 0;
  let totalHighSq = 0;

  // Step through with stride=2 on long tracks for snappy analysis
  const stride = duration > 180 ? 2 : 1;
  let maxBand = 0.001;

  for (let s = 0; s < numSlices; s++) {
    const start = s * samplesPerSlice;
    const end = Math.min(length, start + samplesPerSlice);
    let lowAcc = 0;
    let midAcc = 0;
    let highAcc = 0;
    let peak = 0;
    let count = 0;

    for (let i = start; i < end; i += stride) {
      const x = mono[i];
      lpLow += lpAlphaLow * (x - lpLow);
      lpMid += lpAlphaMid * (x - lpMid);
      const low = lpLow;
      const mid = lpMid - lpLow;
      const high = x - lpMid;

      lowAcc += low * low;
      midAcc += mid * mid;
      highAcc += high * high;
      const ax = Math.abs(x);
      if (ax > peak) peak = ax;
      totalSq += x * x;
      totalLowSq += low * low;
      totalHighSq += high * high;
      count++;
    }

    if (count > 0) {
      const l = Math.sqrt(lowAcc / count);
      const m = Math.sqrt(midAcc / count);
      const h = Math.sqrt(highAcc / count);
      waveform.low[s] = l;
      waveform.mid[s] = m;
      waveform.high[s] = h;
      waveform.peak[s] = peak;
      if (peak > maxBand) maxBand = peak;
    }
  }

  // Normalize waveform peaks
  for (let s = 0; s < numSlices; s++) {
    waveform.peak[s] = Math.min(1, waveform.peak[s] / maxBand);
    waveform.low[s] = Math.min(1, (waveform.low[s] / maxBand) * 1.45);
    waveform.mid[s] = Math.min(1, (waveform.mid[s] / maxBand) * 1.6);
    waveform.high[s] = Math.min(1, (waveform.high[s] / maxBand) * 2.1);
  }

  // 2. BPM & Beat Grid Detection
  const { bpm, beatOffset } = detectBpmAndOffset(mono, sampleRate, hints.bpm);

  // 3. Key & Camelot Wheel Detection
  const keyInfo = hints.camelot
    ? lookupCamelotHint(hints.camelot)
    : detectMusicalKey(mono, sampleRate);

  // 4. Energy & Mood Analysis
  const totalCount = Math.max(1, Math.floor(length / stride));
  const rms = Math.sqrt(totalSq / totalCount);
  const bassRatio = Math.sqrt(totalLowSq / totalCount) / (rms + 1e-6);
  const brightRatio = Math.sqrt(totalHighSq / totalCount) / (rms + 1e-6);

  // Compute Energy (1-10) combining RMS loudness, BPM drive, and bass/high presence
  let rawEnergy = (rms * 18) + ((bpm - 90) / 14) + (brightRatio * 2.2);
  const energy = hints.energy || Math.max(1, Math.min(10, Math.round(rawEnergy)));

  let mood = hints.mood;
  if (!mood) {
    if (energy <= 4 && bpm < 112) mood = 'Chill';
    else if (energy >= 8 && bpm >= 125) mood = 'Peak Time';
    else if (bassRatio > 0.72 && bpm >= 120) mood = 'Heavy Bass';
    else if (energy >= 7) mood = 'Upbeat Club';
    else mood = 'Deep / Groovy';
  }

  return {
    duration,
    bpm: Number(bpm.toFixed(1)),
    beatOffset: Number(beatOffset.toFixed(4)),
    key: keyInfo.key,
    camelot: keyInfo.camelot,
    energy,
    mood,
    bassRatio: Number(bassRatio.toFixed(2)),
    waveform,
  };
}

function lookupCamelotHint(code) {
  const all = [...MAJOR_CAMELOT, ...MINOR_CAMELOT];
  const found = all.find((k) => k.camelot.toUpperCase() === code.toUpperCase());
  return found || MINOR_CAMELOT[9];
}

function detectBpmAndOffset(mono, sampleRate, hintBpm) {
  // Analyze up to 60 seconds from the body of the track
  const maxSamples = Math.min(mono.length, sampleRate * 60);
  const hopSize = 512;
  const frameRate = sampleRate / hopSize;
  const numFrames = Math.floor(maxSamples / hopSize);

  if (numFrames < 40) {
    return { bpm: hintBpm || 124, beatOffset: 0 };
  }

  // Low-pass filtered energy envelope for kick/beat transients
  const lpAlpha = 1 - Math.exp((-2 * Math.PI * 220) / sampleRate);
  let lp = 0;
  const energies = new Float32Array(numFrames);

  for (let f = 0; f < numFrames; f++) {
    let sum = 0;
    const base = f * hopSize;
    for (let i = 0; i < hopSize; i++) {
      const s = mono[base + i];
      lp += lpAlpha * (s - lp);
      sum += lp * lp + s * s * 0.25;
    }
    energies[f] = Math.sqrt(sum / hopSize);
  }

  // Half-wave rectified onset strength
  const onset = new Float32Array(numFrames);
  let meanOnset = 0;
  for (let f = 1; f < numFrames; f++) {
    const diff = energies[f] - energies[f - 1];
    onset[f] = diff > 0 ? diff : 0;
    meanOnset += onset[f];
  }
  meanOnset /= numFrames;

  // Autocorrelation over BPM 75..165
  let bestBpm = hintBpm || 124;
  if (!hintBpm) {
    const minBpm = 75;
    const maxBpm = 165;
    const minLag = Math.floor((60 * frameRate) / maxBpm);
    const maxLag = Math.ceil((60 * frameRate) / minBpm);

    let bestScore = -1;
    let bestLag = Math.round((60 * frameRate) / 124);

    for (let lag = minLag; lag <= maxLag; lag++) {
      let corr = 0;
      const limit = numFrames - lag;
      for (let i = 0; i < limit; i++) {
        corr += onset[i] * onset[i + lag];
      }
      corr /= Math.max(1, limit);

      // Gentle DJ-tempo perceptual weight centered around 124 BPM
      const candidateBpm = (60 * frameRate) / lag;
      const tempoWeight = Math.exp(-0.5 * Math.pow((candidateBpm - 122) / 36, 2));
      const score = corr * (0.75 + 0.25 * tempoWeight);

      if (score > bestScore) {
        bestScore = score;
        bestLag = lag;
      }
    }

    bestBpm = (60 * frameRate) / bestLag;
    // Normalize into 80..158 DJ range
    while (bestBpm < 80) bestBpm *= 2;
    while (bestBpm > 158) bestBpm /= 2;
    bestBpm = Math.round(bestBpm * 2) / 2; // round to nearest 0.5 BPM for clean grid
  }

  // Find best phase offset (downbeat) by summing onset energy at grid positions
  const beatFrames = (60 * frameRate) / bestBpm;
  const phaseSteps = Math.max(12, Math.round(beatFrames));
  let bestPhase = 0;
  let bestPhaseScore = -1;

  for (let p = 0; p < phaseSteps; p++) {
    const phase = (p / phaseSteps) * beatFrames;
    let score = 0;
    for (let pos = phase; pos < numFrames - 1; pos += beatFrames) {
      const idx = Math.round(pos);
      if (idx >= 0 && idx < numFrames) {
        score += onset[idx];
      }
    }
    if (score > bestPhaseScore) {
      bestPhaseScore = score;
      bestPhase = phase;
    }
  }

  let beatOffset = bestPhase / frameRate;
  if (beatOffset < 0.015) beatOffset = 0;
  return { bpm: bestBpm, beatOffset };
}

/**
 * Lightweight 12-pitch-class Chroma extraction via Goertzel resonators
 * and Krumhansl-Schmuckler key correlation.
 */
function detectMusicalKey(mono, sampleRate) {
  // Sample a 12-second window from the middle of the track
  const windowSamples = Math.min(mono.length, Math.floor(sampleRate * 12));
  const start = Math.max(0, Math.floor((mono.length - windowSamples) * 0.4));

  // Downsample by 4x for fast Goertzel on C2..B4 (65Hz..988Hz)
  const decim = 4;
  const dsRate = sampleRate / decim;
  const N = Math.min(32768, Math.floor(windowSamples / decim));
  const buf = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    buf[i] = mono[start + i * decim];
  }

  const chroma = new Float64Array(12);
  // MIDI notes 48 (C3) to 83 (B5)
  for (let midi = 48; midi <= 71; midi++) {
    const freq = 440 * Math.pow(2, (midi - 69) / 12);
    const omega = (2 * Math.PI * freq) / dsRate;
    const coeff = 2 * Math.cos(omega);
    let s1 = 0;
    let s2 = 0;
    for (let i = 0; i < N; i++) {
      const s0 = buf[i] + coeff * s1 - s2;
      s2 = s1;
      s1 = s0;
    }
    const power = s1 * s1 + s2 * s2 - coeff * s1 * s2;
    chroma[midi % 12] += Math.sqrt(Math.max(0, power));
  }

  let bestCorr = -Infinity;
  let bestKey = MINOR_CAMELOT[9]; // fallback 8A

  for (let root = 0; root < 12; root++) {
    const majScore = correlateProfile(chroma, MAJOR_PROFILE, root);
    if (majScore > bestCorr) {
      bestCorr = majScore;
      bestKey = MAJOR_CAMELOT[root];
    }
    const minScore = correlateProfile(chroma, MINOR_PROFILE, root);
    if (minScore > bestCorr) {
      bestCorr = minScore;
      bestKey = MINOR_CAMELOT[root];
    }
  }

  return bestKey;
}

function correlateProfile(chroma, profile, shift) {
  let meanC = 0;
  let meanP = 0;
  for (let i = 0; i < 12; i++) {
    meanC += chroma[i];
    meanP += profile[i];
  }
  meanC /= 12;
  meanP /= 12;

  let num = 0;
  let denC = 0;
  let denP = 0;
  for (let i = 0; i < 12; i++) {
    const dc = chroma[(i + shift) % 12] - meanC;
    const dp = profile[i] - meanP;
    num += dc * dp;
    denC += dc * dc;
    denP += dp * dp;
  }
  return num / (Math.sqrt(denC * denP) + 1e-9);
}

/**
 * Compute Smart Next-Track Match Score (0..100) between Master track and a candidate track.
 * mode: 'maintain' | 'buildup' | 'cooldown'
 */
export function computeTrackMatch(masterTrack, candidateTrack, mode = 'maintain') {
  if (!masterTrack || !candidateTrack || masterTrack.id === candidateTrack.id) {
    return null;
  }

  const reasons = [];

  // 1. BPM Compatibility (weight 42%)
  const mBpm = masterTrack.bpm || 124;
  const cBpm = candidateTrack.bpm || 124;

  // Check normal, half-time, and double-time BPM ratios
  const ratios = [
    { diff: Math.abs(cBpm - mBpm) / mBpm, label: null },
    { diff: Math.abs(cBpm * 2 - mBpm) / mBpm, label: '하프타임 호환' },
    { diff: Math.abs(cBpm / 2 - mBpm) / mBpm, label: '더블타임 호환' },
  ];
  ratios.sort((a, b) => a.diff - b.diff);
  const bestBpmMatch = ratios[0];
  const bpmDiffRaw = cBpm - mBpm;

  let bpmScore = 0;
  if (bestBpmMatch.diff <= 0.025) {
    bpmScore = 100;
    reasons.push(bestBpmMatch.label || `BPM 초근접 (${bpmDiffRaw >= 0 ? '+' : ''}${bpmDiffRaw.toFixed(1)})`);
  } else if (bestBpmMatch.diff <= 0.06) {
    bpmScore = 88 - (bestBpmMatch.diff - 0.025) * 400;
    reasons.push(bestBpmMatch.label || `BPM 자연 연결 (${bpmDiffRaw >= 0 ? '+' : ''}${bpmDiffRaw.toFixed(1)})`);
  } else if (bestBpmMatch.diff <= 0.10) {
    bpmScore = 65;
    reasons.push(`BPM 피치 조절 권장 (${bpmDiffRaw >= 0 ? '+' : ''}${bpmDiffRaw.toFixed(1)})`);
  } else {
    bpmScore = Math.max(15, 50 - bestBpmMatch.diff * 150);
  }

  // 2. Camelot Wheel Harmonic Mixing (weight 35%)
  const mc = parseCamelot(masterTrack.camelot);
  const cc = parseCamelot(candidateTrack.camelot);
  let keyScore = 60;
  let camelotRelation = '';

  if (mc && cc) {
    const circleDist = Math.min(
      (cc.num - mc.num + 12) % 12,
      (mc.num - cc.num + 12) % 12
    );
    if (mc.num === cc.num && mc.letter === cc.letter) {
      keyScore = 100;
      camelotRelation = `동일 키 (${cc.num}${cc.letter})`;
      reasons.push(`키 완벽 일치 (${cc.num}${cc.letter})`);
    } else if (circleDist === 1 && mc.letter === cc.letter) {
      keyScore = 94;
      camelotRelation = `하모닉 인접 (${masterTrack.camelot}→${candidateTrack.camelot})`;
      reasons.push(`하모닉 키 호환 (${masterTrack.camelot}→${candidateTrack.camelot})`);
    } else if (mc.num === cc.num && mc.letter !== cc.letter) {
      keyScore = 90;
      camelotRelation = `나란한조 (${masterTrack.camelot}→${candidateTrack.camelot})`;
      reasons.push(`분위기 전환 키 (${masterTrack.camelot}→${candidateTrack.camelot})`);
    } else if (circleDist === 2 && mc.letter === cc.letter) {
      keyScore = 72;
      camelotRelation = `에너지 점프 (${masterTrack.camelot}→${candidateTrack.camelot})`;
      reasons.push(`에너지 점프 키 (+2)`);
    } else {
      keyScore = 35;
      camelotRelation = `키 차이 주의`;
    }
  }

  // 3. Energy & Mood Flow (weight 23%)
  const mEnergy = masterTrack.energy || 6;
  const cEnergy = candidateTrack.energy || 6;
  const eDiff = cEnergy - mEnergy;
  let energyScore = 70;

  if (mode === 'maintain') {
    const ad = Math.abs(eDiff);
    energyScore = ad === 0 ? 100 : ad === 1 ? 90 : ad === 2 ? 75 : Math.max(25, 70 - ad * 14);
    if (ad <= 1) reasons.push(`에너지 유지 (${cEnergy}/10)`);
  } else if (mode === 'buildup') {
    if (eDiff >= 1 && eDiff <= 3) {
      energyScore = 100;
      reasons.push(`분위기 업 (+${eDiff} 에너지)`);
    } else if (eDiff === 0) {
      energyScore = 75;
    } else if (eDiff > 3) {
      energyScore = 70;
      reasons.push(`급격한 텐션 업`);
    } else {
      energyScore = 35;
    }
  } else if (mode === 'cooldown') {
    if (eDiff <= -1 && eDiff >= -3) {
      energyScore = 100;
      reasons.push(`차분한 전환 (${eDiff} 에너지)`);
    } else if (eDiff === 0) {
      energyScore = 75;
    } else if (eDiff < -3) {
      energyScore = 72;
      reasons.push(`확실한 쿨다운`);
    } else {
      energyScore = 35;
    }
  }

  const totalScore = Math.round(bpmScore * 0.42 + keyScore * 0.35 + energyScore * 0.23);

  let badge = 'MIX';
  if (totalScore >= 88) badge = 'BEST MATCH';
  else if (totalScore >= 75) badge = 'GOOD';
  else if (totalScore >= 60) badge = 'OK';
  else badge = 'CONTRAST';

  return {
    score: Math.max(0, Math.min(100, totalScore)),
    badge,
    reasons: reasons.slice(0, 3),
    camelotRelation,
    bpmDiff: Number(bpmDiffRaw.toFixed(1)),
  };
}
