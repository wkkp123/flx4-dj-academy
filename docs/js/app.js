/**
 * FLX4 DJ Academy — Main Application Controller
 * Coordinates Web Audio Engine, DSP Track Analyzer, DDJ-FLX4 Hardware UI,
 * Smart Next-Track Recommender, Pro DJ Coach Mode, Lessons, and Web MIDI.
 */

import { FLX4AudioEngine } from './audio-engine.js';
import { analyzeAudioBuffer, computeTrackMatch } from './analyzer.js';
import { DEMO_TRACK_SPECS, generateDemoBuffer } from './demo-tracks.js';
import { MENTOR_GUIDES, ACADEMY_LESSONS, LESSON_TIERS } from './mentor.js';
import { FLX4MidiController } from './midi.js';
import { ProDemoPerformer } from './demo-performer.js';

const engine = new FLX4AudioEngine();

// App State
const state = {
  library: [], // { id, title, artist, duration, bpm, beatOffset, key, camelot, energy, mood, waveform, buffer, hotCues }
  padMode: { 1: 'hotcue', 2: 'hotcue' },
  matchMode: 'maintain', // maintain | buildup | cooldown
  sortByMatch: true,
  coachMode: true,
  activeLessonIdx: null, // 0..14 or null
  activeLessonStepIdx: -1,
  activeTierTab: 'beginner',
  completedLessons: new Set(),
  lessonActions: {
    cuePressed1: false,
    bassSwapPrepared: false,
    kpopMidPrepared: false,
    cfxBuildDone: false,
    loopStarted1: false,
    loopHalved1: false,
    loadedInBuildup: false,
    hotCueJumped: false,
    padFxUsed: false,
    nudged: false,
    scratched: 0,
    samplerTriggered: false,
  },
  jogAngle: { 1: 0, 2: 0 },
};

function resetLessonActions() {
  state.lessonActions = {
    cuePressed1: false,
    bassSwapPrepared: false,
    kpopMidPrepared: false,
    cfxBuildDone: false,
    loopStarted1: false,
    loopHalved1: false,
    loadedInBuildup: false,
    hotCueJumped: false,
    padFxUsed: false,
    nudged: false,
    scratched: 0,
    samplerTriggered: false,
  };
}

const PAD_FX_LIST = [
  { id: 'echo-half', label: 'ECHO 1/2', sub: 'BEAT' },
  { id: 'echo-quarter', label: 'ECHO 1/4', sub: 'BEAT' },
  { id: 'hpf-build', label: 'HPF BUILD', sub: 'SWEEP' },
  { id: 'lpf-underwater', label: 'DEEP LPF', sub: 'FILTER' },
  { id: 'vinyl-brake', label: 'VINYL BRAKE', sub: 'SLOW' },
  { id: 'pitch-up', label: 'PITCH UP', sub: 'BUILD' },
  { id: 'echo-out', label: 'ECHO OUT', sub: 'WASH' },
  { id: 'radio-cut', label: 'RADIO CUT', sub: 'BAND' },
];

const SAMPLER_LIST = [
  { label: 'AIRHORN', sub: 'FX 1' },
  { label: 'LASER', sub: 'FX 2' },
  { label: 'SUB DROP', sub: 'FX 3' },
  { label: 'RISER', sub: 'FX 4' },
  { label: 'CLAP', sub: 'DRM 1' },
  { label: 'KICK', sub: 'DRM 2' },
  { label: 'CHIRP', sub: 'SCR 1' },
  { label: 'SIREN', sub: 'FX 5' },
];

const LOOP_BEATS_LIST = [0.25, 0.5, 1, 2, 4, 8, 16, 0];

// Format seconds -> MM:SS.t
function formatTime(sec, showTenths = true) {
  const s = Math.max(0, sec || 0);
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  const whole = Math.floor(rem);
  const tenths = Math.floor((rem - whole) * 10);
  const base = `${String(mins).padStart(2, '0')}:${String(whole).padStart(2, '0')}`;
  return showTenths ? `${base}.${tenths}` : base;
}

function showImportFeedback(msg, isError = false) {
  const el = document.getElementById('import-feedback');
  el.textContent = msg;
  el.classList.remove('hidden', 'error');
  if (isError) el.classList.add('error');
}

function hideImportFeedback() {
  document.getElementById('import-feedback').classList.add('hidden');
}

// =========================================================
// 1. INITIALIZATION & DEMO TRACKS
// =========================================================
async function initApp() {
  bindTopBar();
  bindHardwareControls();
  bindLibraryAndImporter();
  bindKeyboardShortcuts();
  bindCoachHover();
  renderPerformancePads(1);
  renderPerformancePads(2);
  checkServerCapabilities();

  // Initialize AudioContext and load first 4 tracks immediately for instant startup
  const tempCtx = engine.init();

  const addSpecToLibrary = (spec) => {
    const buffer = generateDemoBuffer(tempCtx, spec);
    const analysis = analyzeAudioBuffer(buffer, {
      bpm: spec.bpm,
      camelot: spec.camelot,
      energy: spec.energy,
      mood: spec.mood,
    });
    state.library.push({
      id: spec.id,
      title: spec.title,
      artist: spec.artist,
      buffer,
      hotCues: new Array(8).fill(null),
      ...analysis,
    });
  };

  for (const spec of DEMO_TRACK_SPECS.slice(0, 4)) {
    addSpecToLibrary(spec);
  }

  // Pre-load Deck 1 with Midnight Pulse so waveforms & smart recommendations are immediately alive
  loadTrackToDeck(state.library[0].id, 1);
  renderLibrary();
  updateLessonsUI();

  // Lazily generate & analyze the remaining 8 genre tracks in the background without blocking UI
  const remainingSpecs = DEMO_TRACK_SPECS.slice(4);
  const loadNextDemo = (idx) => {
    if (idx >= remainingSpecs.length) return;
    addSpecToLibrary(remainingSpecs[idx]);
    renderLibrary();
    setTimeout(() => loadNextDemo(idx + 1), 25);
  };
  setTimeout(() => loadNextDemo(0), 60);

  // Start 60fps animation loop for waveforms, jogs, VU meters, and lesson progress
  requestAnimationFrame(animationLoop);
}

async function checkServerCapabilities() {
  const chip = document.getElementById('ytdlp-status');
  try {
    const res = await fetch('/api/capabilities');
    if (!res.ok) throw new Error('static');
    const data = await res.json();
    state.hasLocalBackend = true;
    if (data.ytDlpAvailable) {
      chip.textContent = '✅ 유튜브/링크 추출 활성';
      chip.className = 'status-chip ok';
    } else {
      chip.textContent = '⚡ 직접 링크/파일 지원 (유튜브: yt-dlp 필요)';
      chip.className = 'status-chip warn';
      chip.title = `터미널에서 '${data.installCommand}' 실행 시 유튜브/사운드클라우드 링크 자동 지원`;
    }
  } catch {
    state.hasLocalBackend = false;
    chip.textContent = '🌐 웹 공개 모드 (로컬 파일 · 직접 오디오 링크 지원)';
    chip.className = 'status-chip ok';
  }
}

// =========================================================
// 2. TRACK LOADING & IMPORTING (URL + LOCAL FILES)
// =========================================================
function loadTrackToDeck(trackId, deckId) {
  const track = state.library.find((t) => t.id === trackId);
  if (!track) return;
  engine.init();
  engine.decks[deckId].loadTrack(track, track.buffer);

  // Reset UI tempo slider for this deck
  const tempoSlider = document.getElementById(`tempo-${deckId}`);
  if (tempoSlider) tempoSlider.value = '0';

  document.getElementById(`d${deckId}-title`).textContent = `${track.title} — ${track.artist}`;
  document.getElementById(`d${deckId}-key-badge`).textContent = `${track.camelot} (${track.key})`;
  document.getElementById(`d${deckId}-energy-badge`).textContent = `⚡ E${track.energy} · ${track.mood}`;
  document.getElementById(`sync-${deckId}`).classList.remove('active');

  if (deckId === 2 && state.matchMode === 'buildup') {
    state.lessonActions.loadedInBuildup = true;
  }

  renderPerformancePads(deckId);
  renderLibrary();
  drawOverviewWaveform(deckId);
  checkActiveLesson();
}

async function importFromUrl(url) {
  const trimmed = (url || '').trim();
  if (!trimmed) return;
  showImportFeedback('⏳ 링크에서 오디오를 가져오고 BPM·파형·키를 자동 분석하는 중...');

  try {
    let arrayBuf;
    let title = 'Web Track';
    let artist = 'Web Import';

    if (state.hasLocalBackend) {
      const res = await fetch('/api/import-url', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: trimmed }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        showImportFeedback(data.error || '링크를 가져오지 못했습니다.', true);
        return;
      }
      const audioRes = await fetch(data.track.audioUrl);
      arrayBuf = await audioRes.arrayBuffer();
      title = data.track.title;
      artist = data.track.artist || 'Web Import';
    } else {
      // Static web hosting (GitHub Pages): attempt direct CORS audio fetch
      const directRes = await fetch(trimmed);
      if (!directRes.ok) throw new Error('이 링크는 브라우저에서 직접 불러올 수 없습니다.');
      const ctype = directRes.headers.get('content-type') || '';
      if (!ctype.includes('audio') && !/\.(mp3|wav|m4a|ogg|flac)(\?|$)/i.test(trimmed)) {
        throw new Error('웹 공개 모드에서는 MP3/WAV 직접 링크나 내 기기의 음원 파일(드래그 앤 드롭)을 사용해 주세요!');
      }
      arrayBuf = await directRes.arrayBuffer();
      try {
        const u = new URL(trimmed);
        title = decodeURIComponent(u.pathname.split('/').pop() || 'Web Track').replace(/\.[^/.]+$/, '');
        artist = u.hostname.replace('www.', '');
      } catch {}
    }

    const ctx = engine.init();
    const audioBuffer = await ctx.decodeAudioData(arrayBuf);
    const analysis = analyzeAudioBuffer(audioBuffer);

    const newTrack = {
      id: `url-${Date.now()}`,
      title,
      artist,
      buffer: audioBuffer,
      hotCues: new Array(8).fill(null),
      ...analysis,
    };

    state.library.unshift(newTrack);
    renderLibrary();
    showImportFeedback(`✅ 분석 완료! "${newTrack.title}" (${newTrack.bpm} BPM · ${newTrack.camelot} · ${newTrack.mood}) — 라이브러리에서 LOAD 1/2로 올려보세요!`);
    setTimeout(hideImportFeedback, 7000);
  } catch (err) {
    showImportFeedback(`불러오기 안내: ${err.message} (내 컴퓨터/아이패드의 MP3·WAV 파일은 📂 로컬 음원 추가 또는 드래그 앤 드롭으로 바로 사용할 수 있어요!)`, true);
  }
}

async function importLocalFiles(fileList) {
  const files = Array.from(fileList || []).filter((f) => f.type.startsWith('audio/') || /\.(mp3|wav|m4a|flac|ogg|aac)$/i.test(f.name));
  if (!files.length) {
    showImportFeedback('지원하는 오디오 파일(MP3, WAV, M4A, FLAC, OGG)을 선택해 주세요.', true);
    return;
  }

  const ctx = engine.init();
  showImportFeedback(`⏳ ${files.length}개 음원 파일 자동 분석 중 (BPM · 3밴드 파형 · 비트그리드 · 키 · 에너지)...`);

  let added = 0;
  for (const file of files) {
    try {
      const arrayBuf = await file.arrayBuffer();
      const audioBuffer = await ctx.decodeAudioData(arrayBuf);
      const analysis = analyzeAudioBuffer(audioBuffer);
      const cleanTitle = file.name.replace(/\.[^/.]+$/, '');

      state.library.unshift({
        id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        title: cleanTitle,
        artist: 'Local File',
        buffer: audioBuffer,
        hotCues: new Array(8).fill(null),
        ...analysis,
      });
      added++;
    } catch (err) {
      console.error('File decode error:', file.name, err);
    }
  }

  renderLibrary();
  if (added > 0) {
    showImportFeedback(`✅ ${added}곡 자동 분석 완료! 라이브러리에서 추천 점수를 확인하고 Deck 1 / 2에 올려보세요.`);
    setTimeout(hideImportFeedback, 6000);
  } else {
    showImportFeedback('오디오 파일을 디코딩할 수 없었습니다.', true);
  }
}

// =========================================================
// 3. HARDWARE UI CONTROLS (KNOBS, JOGS, FADERS, PADS)
// =========================================================
function setKnobVisual(wrap, val) {
  const min = parseFloat(wrap.dataset.min);
  const max = parseFloat(wrap.dataset.max);
  const norm = (val - min) / (max - min); // 0..1
  const deg = -135 + norm * 270;
  const ind = wrap.querySelector('.knob-indicator');
  if (ind) ind.style.transform = `rotate(${deg}deg)`;
  wrap.dataset.value = String(val);
}

function applyKnobParam(wrap, val) {
  engine.ensureResumed();
  const param = wrap.dataset.param;
  const deckId = wrap.dataset.deck ? parseInt(wrap.dataset.deck, 10) : null;

  if (param === 'master') engine.setMasterVolume(val);
  else if (param === 'beat-fx-depth') engine.updateBeatFx({ depth: val });
  else if (deckId && engine.decks[deckId]) {
    const d = engine.decks[deckId];
    if (param === 'trim') d.setTrim(val);
    else if (param === 'eq-high') d.setEq('high', val);
    else if (param === 'eq-mid') d.setEq('mid', val);
    else if (param === 'eq-low') d.setEq('low', val);
    else if (param === 'cfx') d.setCfx(val);
  }
  setKnobVisual(wrap, val);
  checkActiveLesson();
}

function bindHardwareControls() {
  // Rotary Knobs (Vertical drag + Double-click reset)
  document.querySelectorAll('.knob-wrap').forEach((wrap) => {
    const defVal = parseFloat(wrap.dataset.default);
    setKnobVisual(wrap, defVal);

    let dragging = false;
    let startY = 0;
    let startVal = defVal;

    const onStart = (clientY) => {
      dragging = true;
      startY = clientY;
      startVal = parseFloat(wrap.dataset.value);
      triggerGuide(wrap.dataset.guide);
    };
    const onMove = (clientY) => {
      if (!dragging) return;
      const min = parseFloat(wrap.dataset.min);
      const max = parseFloat(wrap.dataset.max);
      const delta = (startY - clientY) / 110;
      const next = Math.max(min, Math.min(max, startVal + delta * (max - min)));
      applyKnobParam(wrap, next);
    };
    const onEnd = () => { dragging = false; };

    wrap.addEventListener('mousedown', (e) => {
      e.preventDefault();
      onStart(e.clientY);
    });
    window.addEventListener('mousemove', (e) => onMove(e.clientY));
    window.addEventListener('mouseup', onEnd);

    wrap.addEventListener('touchstart', (e) => {
      if (e.touches[0]) onStart(e.touches[0].clientY);
    }, { passive: true });
    window.addEventListener('touchmove', (e) => {
      if (dragging && e.touches[0]) onMove(e.touches[0].clientY);
    }, { passive: true });
    window.addEventListener('touchend', onEnd);

    wrap.addEventListener('dblclick', () => applyKnobParam(wrap, defVal));
  });

  // Play & Cue Buttons
  [1, 2].forEach((deckId) => {
    const playBtn = document.getElementById(`play-${deckId}`);
    playBtn.addEventListener('click', () => {
      engine.ensureResumed();
      engine.decks[deckId].togglePlay();
      renderLibrary();
      checkActiveLesson();
    });

    const cueBtn = document.getElementById(`cue-${deckId}`);
    cueBtn.addEventListener('mousedown', () => {
      engine.ensureResumed();
      engine.decks[deckId].cuePress();
      cueBtn.classList.add('active');
      if (deckId === 1) state.lessonActions.cuePressed1 = true;
      checkActiveLesson();
    });
    const endCue = () => {
      engine.decks[deckId].cueRelease();
      cueBtn.classList.remove('active');
    };
    cueBtn.addEventListener('mouseup', endCue);
    cueBtn.addEventListener('mouseleave', endCue);

    // Tempo Slider
    const tempoSlider = document.getElementById(`tempo-${deckId}`);
    tempoSlider.addEventListener('input', () => {
      engine.ensureResumed();
      engine.decks[deckId].setTempoPercent(parseFloat(tempoSlider.value));
      document.getElementById(`sync-${deckId}`).classList.remove('active');
      checkActiveLesson();
    });

    // Channel Fader
    const fader = document.getElementById(`fader-${deckId}`);
    fader.addEventListener('input', () => {
      engine.ensureResumed();
      engine.decks[deckId].setFader(parseFloat(fader.value));
      checkActiveLesson();
    });

    // Jog Wheel Scratch / Scrub
    const jog = document.getElementById(`jog-${deckId}`);
    let jogDrag = false;
    let lastX = 0;

    jog.addEventListener('mousedown', (e) => {
      engine.ensureResumed();
      jogDrag = true;
      lastX = e.clientX;
      triggerGuide('jog');
    });
    window.addEventListener('mousemove', (e) => {
      if (!jogDrag) return;
      const dx = e.clientX - lastX;
      lastX = e.clientX;
      engine.decks[deckId].jogScratch(dx * 0.014);
      state.jogAngle[deckId] += dx * 1.4;
      if (Math.abs(dx) > 1) {
        state.lessonActions.scratched += 1;
        checkActiveLesson();
      }
    });
    window.addEventListener('mouseup', () => { jogDrag = false; });

    // Overview waveform click-to-seek
    const ovCanvas = document.getElementById(`wf-ov-${deckId}`);
    ovCanvas.addEventListener('click', (e) => {
      const deck = engine.decks[deckId];
      if (!deck.buffer) return;
      engine.ensureResumed();
      const rect = ovCanvas.getBoundingClientRect();
      const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      deck.seek(ratio * deck.buffer.duration);
    });
  });

  // Action Buttons (Sync, Auto Loop, Nudge, Reset Tempo)
  document.querySelectorAll('[data-action]').forEach((btn) => {
    const action = btn.dataset.action;
    const deckId = parseInt(btn.dataset.deck, 10);

    if (action === 'nudge-back' || action === 'nudge-fwd') {
      const factor = action === 'nudge-back' ? 0.94 : 1.06;
      btn.addEventListener('mousedown', () => {
        engine.ensureResumed();
        engine.decks[deckId].setNudge(factor);
        state.lessonActions.nudged = true;
        checkActiveLesson();
      });
      const release = () => engine.decks[deckId].setNudge(1.0);
      btn.addEventListener('mouseup', release);
      btn.addEventListener('mouseleave', release);
      return;
    }

    btn.addEventListener('click', () => {
      engine.ensureResumed();
      const deck = engine.decks[deckId];
      const other = engine.decks[deckId === 1 ? 2 : 1];

      if (action === 'sync') {
        if (deck.syncTo(other)) {
          document.getElementById(`tempo-${deckId}`).value = deck.tempoPercent.toFixed(1);
          btn.classList.add('active');
          checkActiveLesson();
        }
      } else if (action === 'reset-tempo') {
        deck.setTempoPercent(0);
        document.getElementById(`tempo-${deckId}`).value = '0';
        document.getElementById(`sync-${deckId}`).classList.remove('active');
      } else if (action === 'loop') {
        deck.setBeatLoop(parseFloat(btn.dataset.beats) || 4);
        if (deckId === 1 && deck.loopActive) state.lessonActions.loopStarted1 = true;
        renderPerformancePads(deckId);
        checkActiveLesson();
      } else if (action === 'loop-half') {
        if (deck.loopActive && deck.loopBeats > 0.25) {
          deck.setBeatLoop(deck.loopBeats / 2);
          if (deckId === 1) state.lessonActions.loopHalved1 = true;
        }
        renderPerformancePads(deckId);
        checkActiveLesson();
      } else if (action === 'loop-double') {
        if (deck.loopActive && deck.loopBeats < 16) deck.setBeatLoop(deck.loopBeats * 2);
        renderPerformancePads(deckId);
      } else if (action === 'loop-exit') {
        deck.exitLoop();
        renderPerformancePads(deckId);
        checkActiveLesson();
      }
    });
  });

  // Pad Mode Switching
  document.querySelectorAll('.pad-mode-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const deckId = parseInt(btn.dataset.deck, 10);
      state.padMode[deckId] = btn.dataset.mode;
      btn.parentElement.querySelectorAll('.pad-mode-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      renderPerformancePads(deckId);
      checkActiveLesson();
    });
  });

  // Crossfader
  const xf = document.getElementById('crossfader');
  xf.addEventListener('input', () => {
    engine.ensureResumed();
    engine.setCrossfader(parseFloat(xf.value));
    renderLibrary();
    checkActiveLesson();
  });

  // Smart Fader & Smart CFX
  const btnSmartFader = document.getElementById('btn-smart-fader');
  btnSmartFader.addEventListener('click', () => {
    engine.ensureResumed();
    const next = !engine.smartFader;
    engine.setSmartFader(next);
    btnSmartFader.classList.toggle('active', next);
    document.getElementById('xf-smart-tag').classList.toggle('hidden', !next);
    checkActiveLesson();
  });

  const btnSmartCfx = document.getElementById('btn-smart-cfx');
  btnSmartCfx.addEventListener('click', () => {
    engine.ensureResumed();
    const next = !engine.smartCfx;
    engine.setSmartCfx(next);
    btnSmartCfx.classList.toggle('active', next);
    checkActiveLesson();
  });

  // Beat FX Unit
  const fxTypeSel = document.getElementById('beat-fx-type');
  fxTypeSel.addEventListener('change', () => {
    engine.ensureResumed();
    engine.updateBeatFx({ type: fxTypeSel.value });
  });

  document.querySelectorAll('.fx-ch-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      engine.ensureResumed();
      document.querySelectorAll('.fx-ch-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      engine.updateBeatFx({ channel: btn.dataset.fxch });
    });
  });

  const fxOnBtn = document.getElementById('btn-beat-fx-on');
  fxOnBtn.addEventListener('click', () => {
    engine.ensureResumed();
    const next = !engine.beatFxOn;
    engine.updateBeatFx({ on: next });
    fxOnBtn.classList.toggle('active', next);
    checkActiveLesson();
  });
}

function renderPerformancePads(deckId) {
  const grid = document.getElementById(`pads-${deckId}`);
  const mode = state.padMode[deckId];
  const deck = engine.decks[deckId];
  grid.innerHTML = '';

  for (let i = 0; i < 8; i++) {
    const pad = document.createElement('button');
    pad.className = 'perf-pad';
    pad.dataset.deck = String(deckId);
    pad.dataset.index = String(i);

    if (mode === 'hotcue') {
      pad.dataset.guide = 'hot-cue';
      const cueTime = deck && deck.hotCues[i];
      if (cueTime !== null && cueTime !== undefined) {
        pad.classList.add('set-cue');
        pad.innerHTML = `<span>CUE ${i + 1}</span><span class="pad-sub">${formatTime(cueTime)}</span>`;
      } else {
        pad.innerHTML = `<span>CUE ${i + 1}</span><span class="pad-sub">SET</span>`;
      }
      pad.addEventListener('click', (e) => {
        engine.ensureResumed();
        const wasSet = deck.hotCues[i] !== null;
        deck.triggerHotCue(i, e.shiftKey);
        if (wasSet && !e.shiftKey) {
          state.lessonActions.hotCueJumped = true;
        }
        renderPerformancePads(deckId);
        drawOverviewWaveform(deckId);
        checkActiveLesson();
      });
    } else if (mode === 'loop') {
      pad.dataset.guide = 'beat-loop';
      const beats = LOOP_BEATS_LIST[i];
      if (beats === 0) {
        pad.innerHTML = `<span>EXIT</span><span class="pad-sub">LOOP</span>`;
      } else {
        const label = beats < 1 ? `1/${Math.round(1 / beats)}` : String(beats);
        pad.innerHTML = `<span>${label} BEAT</span><span class="pad-sub">LOOP</span>`;
        if (deck && deck.loopActive && deck.loopBeats === beats) {
          pad.classList.add('active-loop');
        }
      }
      pad.addEventListener('click', () => {
        engine.ensureResumed();
        deck.setBeatLoop(beats);
        renderPerformancePads(deckId);
      });
    } else if (mode === 'padfx') {
      pad.dataset.guide = 'pad-fx';
      const fx = PAD_FX_LIST[i];
      pad.innerHTML = `<span>${fx.label}</span><span class="pad-sub">${fx.sub}</span>`;
      pad.addEventListener('mousedown', () => {
        engine.ensureResumed();
        deck.setPadFx(fx.id, true);
        pad.classList.add('active-fx');
        state.lessonActions.padFxUsed = true;
        checkActiveLesson();
      });
      const release = () => {
        deck.setPadFx(fx.id, false);
        pad.classList.remove('active-fx');
      };
      pad.addEventListener('mouseup', release);
      pad.addEventListener('mouseleave', release);
    } else if (mode === 'sampler') {
      pad.dataset.guide = 'sampler';
      pad.classList.add('sampler-pad');
      const smp = SAMPLER_LIST[i];
      pad.innerHTML = `<span>${smp.label}</span><span class="pad-sub">${smp.sub}</span>`;
      pad.addEventListener('mousedown', () => {
        engine.triggerSample(i);
        pad.classList.add('active-fx');
        state.lessonActions.samplerTriggered = true;
        checkActiveLesson();
        setTimeout(() => pad.classList.remove('active-fx'), 180);
      });
    }

    grid.appendChild(pad);
  }
}

// =========================================================
// 4. LIBRARY & SMART NEXT-TRACK RECOMMENDER UI
// =========================================================
function bindLibraryAndImporter() {
  const urlInput = document.getElementById('url-input');
  document.getElementById('btn-import-url').addEventListener('click', () => {
    importFromUrl(urlInput.value);
    urlInput.value = '';
  });
  urlInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      importFromUrl(urlInput.value);
      urlInput.value = '';
    }
  });

  const fileInput = document.getElementById('file-input');
  document.getElementById('btn-add-files').addEventListener('click', () => fileInput.click());
  fileInput.addEventListener('change', () => {
    importLocalFiles(fileInput.files);
    fileInput.value = '';
  });

  // Global Drag & Drop
  const overlay = document.getElementById('drop-overlay');
  let dragCounter = 0;
  window.addEventListener('dragenter', (e) => {
    e.preventDefault();
    dragCounter++;
    overlay.classList.remove('hidden');
  });
  window.addEventListener('dragover', (e) => e.preventDefault());
  window.addEventListener('dragleave', () => {
    dragCounter--;
    if (dragCounter <= 0) {
      dragCounter = 0;
      overlay.classList.add('hidden');
    }
  });
  window.addEventListener('drop', (e) => {
    e.preventDefault();
    dragCounter = 0;
    overlay.classList.add('hidden');
    if (e.dataTransfer?.files?.length) {
      importLocalFiles(e.dataTransfer.files);
    }
  });

  // Match Mode Filter Pills
  document.querySelectorAll('#match-mode-pills .mode-pill').forEach((pill) => {
    pill.addEventListener('click', () => {
      document.querySelectorAll('#match-mode-pills .mode-pill').forEach((p) => p.classList.remove('active'));
      pill.classList.add('active');
      state.matchMode = pill.dataset.matchMode;
      renderLibrary();
      checkActiveLesson();
    });
  });

  // Sort by Match Toggle
  const sortBtn = document.getElementById('btn-sort-match');
  sortBtn.addEventListener('click', () => {
    state.sortByMatch = !state.sortByMatch;
    sortBtn.classList.toggle('active', state.sortByMatch);
    renderLibrary();
  });
}

function renderLibrary() {
  const tbody = document.getElementById('library-tbody');
  const masterDeck = engine.getMasterDeck();
  const masterTrack = masterDeck ? masterDeck.track : null;

  const refEl = document.getElementById('match-reference');
  if (masterTrack) {
    refEl.textContent = `기준: Deck ${masterDeck.id} (${masterTrack.title} · ${masterTrack.bpm} BPM · ${masterTrack.camelot} · E${masterTrack.energy})`;
  } else {
    refEl.textContent = '기준 트랙 없음 (곡을 데크에 올려보세요)';
  }

  // Compute match scores
  const rows = state.library.map((track) => {
    const match = masterTrack ? computeTrackMatch(masterTrack, track, state.matchMode) : null;
    const onDeck1 = engine.decks[1]?.track?.id === track.id;
    const onDeck2 = engine.decks[2]?.track?.id === track.id;
    return { track, match, onDeck1, onDeck2 };
  });

  if (state.sortByMatch && masterTrack) {
    rows.sort((a, b) => {
      const sa = a.match ? a.match.score : -1;
      const sb = b.match ? b.match.score : -1;
      return sb - sa;
    });
  }

  tbody.innerHTML = '';
  for (const { track, match, onDeck1, onDeck2 } of rows) {
    const tr = document.createElement('tr');
    if (onDeck1 || onDeck2) tr.classList.add('is-loaded');

    let matchHtml = '<span class="dim">기준 트랙 재생 중</span>';
    if (masterTrack && masterTrack.id === track.id) {
      matchHtml = `<span class="match-score good">🎧 현재 기준 (Deck ${masterDeck.id})</span>`;
    } else if (match) {
      const cls = match.score >= 88 ? 'best' : match.score >= 75 ? 'good' : match.score >= 60 ? 'ok' : 'low';
      matchHtml = `
        <div class="match-cell">
          <div class="match-top">
            <span class="match-score ${cls}">${match.score >= 88 ? '★ ' : ''}${match.score}% ${match.badge}</span>
          </div>
          <div class="match-reasons">${match.reasons.join(' · ') || '분위기 전환용'}</div>
        </div>
      `;
    }

    tr.innerHTML = `
      <td>
        <div class="lib-track-name">${track.title} ${onDeck1 ? '<span class="deck-pill d1">D1</span>' : ''} ${onDeck2 ? '<span class="deck-pill d2">D2</span>' : ''}</div>
        <div class="lib-track-artist">${track.artist} · ${formatTime(track.duration, false)}</div>
      </td>
      <td><canvas class="mini-wf" width="110" height="26"></canvas></td>
      <td class="mono"><strong>${track.bpm.toFixed(1)}</strong></td>
      <td><span class="key-pill">${track.camelot}</span> <span class="dim" style="font-size:10.5px">${track.key}</span></td>
      <td>
        <div class="energy-meter">
          <div class="energy-bar"><div class="energy-fill" style="width:${track.energy * 10}%"></div></div>
          <span class="mono" style="font-size:11px">${track.energy}/10</span>
        </div>
        <span class="mood-tag">${track.mood}</span>
      </td>
      <td>${matchHtml}</td>
      <td>
        <div class="load-btns">
          <button class="load-btn d1" data-load-id="${track.id}" data-load-deck="1">LOAD 1</button>
          <button class="load-btn d2" data-load-id="${track.id}" data-load-deck="2">LOAD 2</button>
        </div>
      </td>
    `;

    // Draw mini 3-band waveform
    const miniCanvas = tr.querySelector('.mini-wf');
    drawMiniWaveform(miniCanvas, track.waveform);

    tr.querySelectorAll('.load-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        loadTrackToDeck(btn.dataset.loadId, parseInt(btn.dataset.loadDeck, 10));
      });
    });

    tbody.appendChild(tr);
  }
}

// =========================================================
// 5. 3-BAND COLORED WAVEFORMS & 60FPS ANIMATION LOOP
// =========================================================
function drawMiniWaveform(canvas, wf) {
  if (!canvas || !wf) return;
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  const slices = wf.peak.length;
  const midY = h / 2;

  for (let x = 0; x < w; x++) {
    const idx = Math.floor((x / w) * slices);
    const l = wf.low[idx];
    const m = wf.mid[idx];
    const hi = wf.high[idx];
    const peak = wf.peak[idx];
    const barH = Math.max(1, peak * midY * 0.92);

    const r = Math.min(255, Math.round(40 + m * 160 + hi * 180));
    const g = Math.min(255, Math.round(80 + m * 190 + hi * 160));
    const b = Math.min(255, Math.round(140 + l * 150 + hi * 110));
    ctx.fillStyle = `rgb(${r},${g},${b})`;
    ctx.fillRect(x, midY - barH, 1, barH * 2);
  }
}

function drawOverviewWaveform(deckId) {
  const canvas = document.getElementById(`wf-ov-${deckId}`);
  const deck = engine.decks[deckId];
  if (!canvas) return;

  const rect = canvas.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  const w = Math.max(100, Math.floor(rect.width * dpr));
  const h = Math.max(18, Math.floor(rect.height * dpr));
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }

  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, w, h);
  if (!deck || !deck.track || !deck.track.waveform) return;

  const wf = deck.track.waveform;
  const slices = wf.peak.length;
  const midY = h / 2;

  for (let x = 0; x < w; x += Math.max(1, Math.floor(dpr))) {
    const idx = Math.floor((x / w) * slices);
    const l = wf.low[idx];
    const m = wf.mid[idx];
    const hi = wf.high[idx];
    const barH = Math.max(1, wf.peak[idx] * midY * 0.9);
    const r = Math.min(255, Math.round(35 + m * 150 + hi * 180));
    const g = Math.min(255, Math.round(75 + m * 185 + hi * 150));
    const b = Math.min(255, Math.round(155 + l * 140));
    ctx.fillStyle = `rgb(${r},${g},${b})`;
    ctx.fillRect(x, midY - barH, Math.max(1, dpr), barH * 2);
  }

  // Hot Cue markers
  const dur = deck.buffer.duration || 1;
  deck.hotCues.forEach((cueT) => {
    if (cueT !== null) {
      const cx = (cueT / dur) * w;
      ctx.fillStyle = '#00d2ff';
      ctx.fillRect(cx - 1, 0, 2 * dpr, h);
    }
  });

  // Playhead line
  const curX = (deck.getCurrentTime() / dur) * w;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(curX - dpr, 0, 2 * dpr, h);
}

function drawZoomWaveform(deckId) {
  const canvas = document.getElementById(`wf-zoom-${deckId}`);
  const deck = engine.decks[deckId];
  if (!canvas) return;

  const rect = canvas.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  const w = Math.max(200, Math.floor(rect.width * dpr));
  const h = Math.max(40, Math.floor(rect.height * dpr));
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }

  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, w, h);

  if (!deck || !deck.track || !deck.buffer) {
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.font = `${12 * dpr}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(`DECK ${deckId} — 아래 라이브러리에서 LOAD ${deckId} 버튼으로 곡을 올려보세요`, w / 2, h / 2 + 4 * dpr);
    return;
  }

  const dur = deck.buffer.duration;
  const curTime = deck.getCurrentTime();
  const windowSec = 8.0; // 8 seconds visible across width
  const startTime = curTime - windowSec / 2;
  const endTime = curTime + windowSec / 2;
  const pxPerSec = w / windowSec;

  // Loop region highlight
  if (deck.loopActive && deck.loopEnd > deck.loopStart) {
    const lx1 = (deck.loopStart - startTime) * pxPerSec;
    const lx2 = (deck.loopEnd - startTime) * pxPerSec;
    ctx.fillStyle = 'rgba(255, 190, 46, 0.16)';
    ctx.fillRect(lx1, 0, lx2 - lx1, h);
  }

  // 3-Band Waveform Bars
  const wf = deck.track.waveform;
  const slices = wf.peak.length;
  const midY = h / 2;
  const stepPx = Math.max(2, Math.floor(2 * dpr));

  for (let x = 0; x < w; x += stepPx) {
    const t = startTime + x / pxPerSec;
    if (t < 0 || t >= dur) continue;
    const idx = Math.min(slices - 1, Math.floor((t / dur) * slices));

    const lowH = wf.low[idx] * midY * 0.92;
    const midH = wf.mid[idx] * midY * 0.78;
    const highH = wf.high[idx] * midY * 0.56;

    // Low (Deep Blue/Indigo)
    ctx.fillStyle = deckId === 1 ? 'rgba(0, 145, 255, 0.85)' : 'rgba(255, 90, 40, 0.85)';
    ctx.fillRect(x, midY - lowH, stepPx - 0.5, lowH * 2);

    // Mid (Teal/Amber)
    ctx.fillStyle = deckId === 1 ? 'rgba(56, 232, 195, 0.82)' : 'rgba(255, 190, 60, 0.82)';
    ctx.fillRect(x, midY - midH, stepPx - 0.5, midH * 2);

    // High (Crisp White/Cyan)
    ctx.fillStyle = 'rgba(235, 248, 255, 0.9)';
    ctx.fillRect(x, midY - highH, stepPx - 0.5, highH * 2);
  }

  // Beat Grid Lines (Red Downbeat every 4 beats, White on beats)
  const beatSec = 60 / (deck.track.bpm || 124);
  const beatOffset = deck.track.beatOffset || 0;
  const firstBeatIdx = Math.floor((startTime - beatOffset) / beatSec);
  const lastBeatIdx = Math.ceil((endTime - beatOffset) / beatSec);

  for (let b = firstBeatIdx; b <= lastBeatIdx; b++) {
    const bt = beatOffset + b * beatSec;
    if (bt < 0 || bt > dur) continue;
    const bx = (bt - startTime) * pxPerSec;
    const isDownbeat = ((b % 4) + 4) % 4 === 0;
    ctx.fillStyle = isDownbeat ? 'rgba(255, 59, 92, 0.92)' : 'rgba(255, 255, 255, 0.28)';
    ctx.fillRect(bx, 0, isDownbeat ? 2 * dpr : 1 * dpr, h);
  }

  // Hot Cue Flags
  deck.hotCues.forEach((cueT, idx) => {
    if (cueT === null || cueT < startTime || cueT > endTime) return;
    const cx = (cueT - startTime) * pxPerSec;
    ctx.fillStyle = '#00d2ff';
    ctx.fillRect(cx, 0, 2 * dpr, h);
    ctx.fillRect(cx, 0, 14 * dpr, 13 * dpr);
    ctx.fillStyle = '#041018';
    ctx.font = `bold ${9 * dpr}px sans-serif`;
    ctx.textAlign = 'left';
    ctx.fillText(String(idx + 1), cx + 4 * dpr, 10 * dpr);
  });
}

function animationLoop() {
  [1, 2].forEach((id) => {
    const deck = engine.decks[id];
    if (!deck) return;

    drawZoomWaveform(id);
    if (deck.isPlaying) {
      drawOverviewWaveform(id);
      state.jogAngle[id] = (state.jogAngle[id] + 3.2 * deck.getPlaybackRate()) % 360;
    }

    // Rotate Jog Platter
    const platter = document.getElementById(`jog-platter-${id}`);
    if (platter) platter.style.transform = `rotate(${state.jogAngle[id]}deg)`;

    // Update Readouts
    const cur = deck.getCurrentTime();
    const dur = deck.buffer ? deck.buffer.duration : 0;
    document.getElementById(`d${id}-time`).textContent = formatTime(cur);
    document.getElementById(`d${id}-rem`).textContent = `-${formatTime(Math.max(0, dur - cur), false)}`;

    const effBpm = deck.getEffectiveBpm();
    document.getElementById(`d${id}-bpm`).textContent = effBpm ? effBpm.toFixed(1) : '000.0';
    document.getElementById(`jog-bpm-${id}`).textContent = effBpm ? effBpm.toFixed(1) : '--';
    document.getElementById(`jog-state-${id}`).textContent = deck.isPlaying ? 'PLAYING' : deck.track ? 'PAUSED' : 'EMPTY';

    const pct = deck.track ? (deck.getPlaybackRate() - 1) * 100 : 0;
    document.getElementById(`d${id}-tempo-pct`).textContent = `${pct >= 0 ? '+' : ''}${pct.toFixed(1)}%`;

    document.getElementById(`play-${id}`).classList.toggle('playing', deck.isPlaying);

    // VU Meters
    const level = deck.getMeterLevel();
    const vu = document.getElementById(`vu-${id}`);
    if (vu) vu.style.height = `${Math.round(level * 100)}%`;
  });

  const masterVu = document.getElementById('vu-m');
  if (masterVu) masterVu.style.height = `${Math.round(engine.getMasterMeterLevel() * 100)}%`;

  requestAnimationFrame(animationLoop);
}

// =========================================================
// 6. DJ MASTER COACH MODE & INTERACTIVE LESSONS
// =========================================================
function triggerGuide(guideKey) {
  if (!state.coachMode || state.activeLessonIdx !== null) return;
  const g = MENTOR_GUIDES[guideKey];
  if (!g) return;

  document.getElementById('coach-badge').textContent = 'PRO DJ MENTOR';
  document.getElementById('coach-title').textContent = `${g.title} — ${g.subtitle}`;
  document.getElementById('coach-desc').innerHTML = `<strong>이게 뭔가요?</strong> ${g.what}<br/><strong>프로 DJ의 실전 비법:</strong> ${g.proTip}`;
  document.getElementById('coach-tip').innerHTML = `🎯 <strong>지금 바로 해보기:</strong> ${g.tryNow}`;
}

function bindCoachHover() {
  document.addEventListener('mouseover', (e) => {
    const el = e.target.closest('[data-guide]');
    if (el) triggerGuide(el.dataset.guide);
  });
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-guide]');
    if (el) triggerGuide(el.dataset.guide);
  });
}

let activeCalloutTarget = null;

function clearLessonHighlights() {
  document.querySelectorAll('.lesson-highlight').forEach((el) => el.classList.remove('lesson-highlight'));
  activeCalloutTarget = null;
}

function hideLessonCallout() {
  const el = document.getElementById('lesson-callout');
  if (el) el.classList.add('hidden');
  activeCalloutTarget = null;
}

function positionLessonCallout() {
  const callout = document.getElementById('lesson-callout');
  if (!callout || callout.classList.contains('hidden') || !activeCalloutTarget) return;

  const rect = activeCalloutTarget.getBoundingClientRect();
  if (rect.width === 0 && rect.height === 0) return;

  const cw = callout.offsetWidth || 260;
  const ch = callout.offsetHeight || 86;
  const margin = 14;

  // Prefer placing above target; flip below if near top bar
  let placeAbove = rect.top > ch + 84;
  let top = placeAbove ? rect.top - ch - margin : rect.bottom + margin;
  if (!placeAbove && top + ch > window.innerHeight - 10) {
    top = Math.max(64, window.innerHeight - ch - 10);
  }

  const targetCenterX = rect.left + rect.width / 2;
  let left = targetCenterX - cw / 2;
  left = Math.max(12, Math.min(window.innerWidth - cw - 12, left));

  callout.style.top = `${Math.round(top)}px`;
  callout.style.left = `${Math.round(left)}px`;
  callout.classList.toggle('pos-top', placeAbove);
  callout.classList.toggle('pos-bottom', !placeAbove);

  const arrow = document.getElementById('callout-arrow');
  if (arrow) {
    const arrowLeft = Math.max(18, Math.min(cw - 24, targetCenterX - left - 6));
    arrow.style.left = `${Math.round(arrowLeft)}px`;
  }
}

function showLessonCallout(step, stepIdx, totalSteps, shouldScroll = false) {
  clearLessonHighlights();
  const target = step.selector ? document.querySelector(step.selector) : null;
  if (!target) {
    hideLessonCallout();
    return;
  }

  target.classList.add('lesson-highlight');
  activeCalloutTarget = target;

  const callout = document.getElementById('lesson-callout');
  document.getElementById('callout-step-pill').textContent = totalSteps > 1 ? `STEP ${stepIdx + 1}/${totalSteps}` : '👉 여기!';
  document.getElementById('callout-title').textContent = step.bubbleTitle;
  document.getElementById('callout-text').textContent = step.bubbleText;
  callout.classList.remove('hidden');

  if (shouldScroll) {
    const r = target.getBoundingClientRect();
    if (r.top < 75 || r.bottom > window.innerHeight - 30) {
      target.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }
  requestAnimationFrame(positionLessonCallout);
}

window.addEventListener('scroll', positionLessonCallout, { passive: true });
window.addEventListener('resize', positionLessonCallout, { passive: true });

function setCrossfaderUI(val) {
  engine.setCrossfader(val);
  const el = document.getElementById('crossfader');
  if (el) el.value = String(val);
}

function setFaderUI(deckId, val) {
  engine.decks[deckId]?.setFader(val);
  const el = document.getElementById(`fader-${deckId}`);
  if (el) el.value = String(val);
}

function setTempoUI(deckId, pct) {
  engine.decks[deckId]?.setTempoPercent(pct);
  const el = document.getElementById(`tempo-${deckId}`);
  if (el) el.value = pct.toFixed(1);
}

function setSmartFaderUI(enabled) {
  engine.setSmartFader(enabled);
  document.getElementById('btn-smart-fader')?.classList.toggle('active', enabled);
  document.getElementById('xf-smart-tag')?.classList.toggle('hidden', !enabled);
}

function setSmartCfxUI(enabled) {
  engine.setSmartCfx(enabled);
  document.getElementById('btn-smart-cfx')?.classList.toggle('active', enabled);
}

function setBeatFxUI(opts) {
  engine.updateBeatFx(opts);
  if (opts.type) {
    const sel = document.getElementById('beat-fx-type');
    if (sel) sel.value = opts.type;
  }
  if (opts.on !== undefined) {
    document.getElementById('btn-beat-fx-on')?.classList.toggle('active', opts.on);
  }
}

function setPadModeUI(deckId, mode) {
  state.padMode[deckId] = mode;
  document.querySelectorAll(`.pad-mode-btn[data-deck="${deckId}"]`).forEach((b) => {
    b.classList.toggle('active', b.dataset.mode === mode);
  });
  renderPerformancePads(deckId);
}

const demoPerformer = new ProDemoPerformer({
  engine,
  state,
  loadTrackToDeck,
  applyKnobParam,
  setPadMode: setPadModeUI,
  renderPerformancePads,
  renderLibrary,
  setCrossfaderUI,
  setFaderUI,
  setTempoUI,
  setSmartFaderUI,
  setSmartCfxUI,
  setBeatFxUI,
  onNarration: (text) => {
    document.getElementById('coach-badge').textContent = '🎬 PRO DJ LIVE DEMO';
    document.getElementById('coach-tip').innerHTML = `<strong>${text}</strong>`;
  },
  onFinish: (wasCancelled) => {
    const dock = document.getElementById('coach-dock');
    dock.classList.remove('demo-running');
    document.getElementById('btn-stop-demo').classList.add('hidden');
    if (state.activeLessonIdx !== null) {
      document.getElementById('btn-watch-demo').classList.remove('hidden');
      resetLessonActions();
      state.activeLessonStepIdx = -1;
      checkActiveLesson();
      if (!wasCancelled) {
        const tipEl = document.getElementById('coach-tip');
        tipEl.innerHTML = `✨ <strong>시연 끝! 이제 네 차례야:</strong> ${tipEl.innerHTML}`;
      }
    }
  },
});

function startLesson(idx) {
  if (demoPerformer.isRunning()) demoPerformer.stop();
  clearLessonHighlights();
  hideLessonCallout();
  resetLessonActions();
  state.activeLessonStepIdx = -1;

  if (idx === null || idx < 0 || idx >= ACADEMY_LESSONS.length) {
    state.activeLessonIdx = null;
    document.getElementById('coach-dock').classList.remove('lesson-active', 'demo-running');
    document.getElementById('btn-start-lesson').classList.remove('hidden');
    document.getElementById('btn-watch-demo').classList.add('hidden');
    document.getElementById('btn-stop-demo').classList.add('hidden');
    document.getElementById('btn-next-lesson').classList.add('hidden');
    document.getElementById('btn-exit-lesson').classList.add('hidden');
    return;
  }

  state.activeLessonIdx = idx;
  const lesson = ACADEMY_LESSONS[idx];
  const tierMeta = LESSON_TIERS[lesson.tier];
  const dock = document.getElementById('coach-dock');
  dock.classList.add('lesson-active');

  document.getElementById('coach-badge').textContent = `${tierMeta.icon} ${tierMeta.badge} ${lesson.num}/5`;
  document.getElementById('coach-title').textContent = lesson.title;
  document.getElementById('coach-desc').textContent = lesson.coachIntro;
  document.getElementById('btn-start-lesson').classList.add('hidden');
  document.getElementById('btn-watch-demo').classList.remove('hidden');
  document.getElementById('btn-stop-demo').classList.add('hidden');
  document.getElementById('btn-next-lesson').classList.add('hidden');
  document.getElementById('btn-exit-lesson').classList.remove('hidden');

  document.getElementById('lessons-modal').classList.add('hidden');
  checkActiveLesson();
}

function checkActiveLesson() {
  if (state.activeLessonIdx === null || demoPerformer.isRunning()) return;
  const lesson = ACADEMY_LESSONS[state.activeLessonIdx];
  const d1 = engine.decks[1];
  const d2 = engine.decks[2];

  // Update compound milestone flags
  if (!engine.smartFader && Math.abs(engine.crossfader) <= 0.35 && (d2?.eqLow ?? 0) <= -0.6) {
    state.lessonActions.bassSwapPrepared = true;
  }
  if ((d2?.eqMid ?? 0) <= -0.5) {
    state.lessonActions.kpopMidPrepared = true;
  }
  if (engine.smartCfx && (d1?.cfxValue ?? 0) >= 0.4) {
    state.lessonActions.cfxBuildDone = true;
  }

  const snapshot = {
    deck1Track: d1?.track,
    deck1Playing: Boolean(d1?.isPlaying),
    deck1EqLow: d1?.eqLow ?? 0,
    deck1EqMid: d1?.eqMid ?? 0,
    deck1Cfx: d1?.cfxValue ?? 0,
    deck1Fader: d1?.fader ?? 0.85,
    deck1LoopActive: Boolean(d1?.loopActive),
    deck2Track: d2?.track,
    deck2Playing: Boolean(d2?.isPlaying),
    deck2Sync: Boolean(d2?.syncEnabled),
    deck2EqLow: d2?.eqLow ?? 0,
    deck2EqMid: d2?.eqMid ?? 0,
    deck2Cfx: d2?.cfxValue ?? 0,
    deck2TempoPct: d2?.tempoPercent ?? 0,
    smartFader: engine.smartFader,
    smartCfx: engine.smartCfx,
    beatFxOn: engine.beatFxOn,
    crossfader: engine.crossfader,
    matchMode: state.matchMode,
    padMode1: state.padMode[1],
    actions: {
      ...state.lessonActions,
      hotCueCount: d1 ? d1.hotCues.filter((c) => c !== null).length : 0,
    },
  };

  // Find first incomplete step in this lesson
  const nextStepIdx = lesson.steps.findIndex((st) => !st.done(snapshot));

  if (nextStepIdx === -1) {
    // All steps completed!
    state.completedLessons.add(lesson.id);
    clearLessonHighlights();
    hideLessonCallout();
    state.activeLessonStepIdx = lesson.steps.length;

    const tierMeta = LESSON_TIERS[lesson.tier];
    document.getElementById('coach-badge').textContent = `✅ ${tierMeta.badge} ${lesson.num}강 완료!`;
    document.getElementById('coach-tip').innerHTML = `🎉 <strong>마스터 코치:</strong> ${lesson.completeMsg}`;

    const nextBtn = document.getElementById('btn-next-lesson');
    nextBtn.classList.remove('hidden');
    nextBtn.textContent = state.activeLessonIdx < ACADEMY_LESSONS.length - 1 ? '다음 레슨으로 →' : '🏆 전 과정 졸업 (자유 디제잉)';
    updateLessonsUI();
  } else {
    const step = lesson.steps[nextStepIdx];
    document.getElementById('coach-tip').innerHTML =
      `🎯 <strong>현재 미션 (${nextStepIdx + 1}/${lesson.steps.length}):</strong> ${step.bubbleTitle} — ${step.bubbleText}`;

    const stepChanged = state.activeLessonStepIdx !== nextStepIdx;
    state.activeLessonStepIdx = nextStepIdx;
    showLessonCallout(step, nextStepIdx, lesson.steps.length, stepChanged);
  }
}

function updateLessonsUI() {
  document.getElementById('btn-lessons').innerHTML =
    `<span>📘 레슨 커리큘럼 (${state.completedLessons.size}/${ACADEMY_LESSONS.length})</span>`;

  // Per-tier counts
  ['beginner', 'intermediate', 'advanced', 'kpop'].forEach((tier) => {
    const tierLessons = ACADEMY_LESSONS.filter((l) => l.tier === tier);
    const doneCount = tierLessons.filter((l) => state.completedLessons.has(l.id)).length;
    const countEl = document.getElementById(`tier-count-${tier}`);
    if (countEl) countEl.textContent = `${doneCount}/${tierLessons.length}`;
  });

  // Render active tier lessons
  const list = document.getElementById('lessons-list');
  list.innerHTML = '';
  ACADEMY_LESSONS.forEach((lesson, idx) => {
    if (lesson.tier !== state.activeTierTab) return;
    const done = state.completedLessons.has(lesson.id);
    const item = document.createElement('div');
    item.className = `lesson-item ${done ? 'completed' : ''}`;
    item.innerHTML = `
      <div>
        <h4>${lesson.title}</h4>
        <p>${lesson.coachIntro}</p>
      </div>
      <span class="lesson-status ${done ? 'd1' : 'dim'}">${done ? '✅ 완료' : `${lesson.steps.length}단계 · 시작 →`}</span>
    `;
    item.addEventListener('click', () => startLesson(idx));
    list.appendChild(item);
  });
}

// =========================================================
// 7. TOP BAR, MODALS, KEYBOARD & WEB MIDI
// =========================================================
function bindTopBar() {
  const coachBtn = document.getElementById('btn-coach-mode');
  coachBtn.addEventListener('click', () => {
    state.coachMode = !state.coachMode;
    coachBtn.classList.toggle('active', state.coachMode);
    coachBtn.innerHTML = `<span class="dot"></span><span>🎓 DJ 코치 모드 ${state.coachMode ? 'ON' : 'OFF'}</span>`;
  });

  document.getElementById('btn-lessons').addEventListener('click', () => {
    updateLessonsUI();
    document.getElementById('lessons-modal').classList.remove('hidden');
  });

  document.getElementById('btn-shortcuts').addEventListener('click', () => {
    document.getElementById('shortcuts-modal').classList.remove('hidden');
  });

  document.querySelectorAll('.close-modal').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.getElementById(btn.dataset.close).classList.add('hidden');
    });
  });

  document.getElementById('btn-start-lesson').addEventListener('click', () => startLesson(0));
  document.getElementById('btn-exit-lesson').addEventListener('click', () => startLesson(null));
  document.getElementById('btn-watch-demo').addEventListener('click', () => {
    if (state.activeLessonIdx === null) return;
    const lesson = ACADEMY_LESSONS[state.activeLessonIdx];
    clearLessonHighlights();
    hideLessonCallout();
    document.getElementById('coach-dock').classList.add('demo-running');
    document.getElementById('btn-watch-demo').classList.add('hidden');
    document.getElementById('btn-stop-demo').classList.remove('hidden');
    demoPerformer.playLessonDemo(lesson.id);
  });
  document.getElementById('btn-stop-demo').addEventListener('click', () => {
    demoPerformer.stop();
  });
  document.getElementById('btn-next-lesson').addEventListener('click', () => {
    if (state.activeLessonIdx < ACADEMY_LESSONS.length - 1) {
      startLesson(state.activeLessonIdx + 1);
    } else {
      startLesson(null);
    }
  });

  // Lesson Tier Tabs (Beginner / Intermediate / Advanced)
  document.querySelectorAll('#lesson-tier-tabs .tier-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('#lesson-tier-tabs .tier-tab').forEach((t) => t.classList.remove('active'));
      tab.classList.add('active');
      state.activeTierTab = tab.dataset.tier;
      updateLessonsUI();
    });
  });

  // Web MIDI Connection
  const midiBtn = document.getElementById('btn-midi');
  const midi = new FLX4MidiController({
    onPlayToggle: (deck) => { engine.ensureResumed(); engine.decks[deck].togglePlay(); },
    onCuePress: (deck) => { engine.ensureResumed(); engine.decks[deck].cuePress(); },
    onCueRelease: (deck) => engine.decks[deck].cueRelease(),
    onSync: (deck) => {
      const other = engine.decks[deck === 1 ? 2 : 1];
      engine.decks[deck].syncTo(other);
    },
    onCrossfader: (val) => {
      engine.setCrossfader(val);
      document.getElementById('crossfader').value = String(val);
    },
    onFader: (deck, val) => {
      engine.decks[deck].setFader(val);
      document.getElementById(`fader-${deck}`).value = String(val);
    },
    onEq: (deck, band, val) => engine.decks[deck].setEq(band, val),
    onCfx: (deck, val) => engine.decks[deck].setCfx(val),
    onTrim: (deck, val) => engine.decks[deck].setTrim(val),
    onTempo: (deck, pct) => {
      engine.decks[deck].setTempoPercent(pct);
      document.getElementById(`tempo-${deck}`).value = pct.toFixed(1);
    },
    onJog: (deck, delta) => engine.decks[deck].jogScratch(delta),
    onHotCue: (deck, idx) => {
      engine.decks[deck].triggerHotCue(idx);
      renderPerformancePads(deck);
    },
  });

  midi.onStatusChange = (devices) => {
    if (devices.length) {
      midiBtn.classList.add('active');
      midiBtn.innerHTML = `<span class="dot"></span><span>🎹 ${devices[0].slice(0, 14)}</span>`;
    }
  };

  midiBtn.addEventListener('click', async () => {
    const res = await midi.connect();
    showImportFeedback(res.message, !res.ok);
    setTimeout(hideImportFeedback, 5000);
  });
}

function bindKeyboardShortcuts() {
  window.addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT' || e.target.tagName === 'TEXTAREA') return;
    const k = e.key.toLowerCase();

    if (k === 'q') { engine.ensureResumed(); engine.decks[1].togglePlay(); checkActiveLesson(); }
    else if (k === 'p') { engine.ensureResumed(); engine.decks[2].togglePlay(); checkActiveLesson(); }
    else if (k === 'w') { engine.ensureResumed(); engine.decks[1].cuePress(); }
    else if (k === 'o') { engine.ensureResumed(); engine.decks[2].cuePress(); }
    else if (k === 'a') {
      const next = Math.max(-1, engine.crossfader - 0.12);
      engine.setCrossfader(next);
      document.getElementById('crossfader').value = next.toFixed(2);
      checkActiveLesson();
    } else if (k === 'd') {
      const next = Math.min(1, engine.crossfader + 0.12);
      engine.setCrossfader(next);
      document.getElementById('crossfader').value = next.toFixed(2);
      checkActiveLesson();
    } else if (k === 's') {
      engine.setCrossfader(0);
      document.getElementById('crossfader').value = '0';
    } else if (k === 'f') {
      document.getElementById('btn-smart-fader').click();
    } else if (k === 'g') {
      document.getElementById('btn-coach-mode').click();
    } else if (['1', '2', '3', '4'].includes(k)) {
      const pad = document.querySelector(`#pads-1 .perf-pad[data-index="${parseInt(k, 10) - 1}"]`);
      if (pad) pad.click();
    } else if (['7', '8', '9', '0'].includes(k)) {
      const idx = k === '0' ? 3 : parseInt(k, 10) - 7;
      const pad = document.querySelector(`#pads-2 .perf-pad[data-index="${idx}"]`);
      if (pad) pad.click();
    }
  });

  window.addEventListener('keyup', (e) => {
    const k = e.key.toLowerCase();
    if (k === 'w') engine.decks[1]?.cueRelease();
    else if (k === 'o') engine.decks[2]?.cueRelease();
  });
}

// Boot the Studio
initApp();
