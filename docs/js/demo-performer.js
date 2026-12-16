/**
 * FLX4 DJ Academy — Pro DJ Live Demo Performer ("Ghost Hand")
 * Physically animates knobs, faders, crossfader, jog wheel, and pads in real time
 * with live Web Audio output so beginners can SEE and HEAR the exact pro technique
 * for every single lesson (Beginner 1-5, Intermediate 1-5, Advanced 1-5).
 */

export class ProDemoPerformer {
  constructor(hooks) {
    // hooks: { engine, state, loadTrackToDeck, applyKnobParam, setPadMode, renderPerformancePads, renderLibrary, setCrossfaderUI, setFaderUI, setTempoUI, setSmartFaderUI, setSmartCfxUI, setBeatFxUI, onNarration, onFinish }
    this.hooks = hooks;
    this.running = false;
    this.cancelToken = 0;
  }

  isRunning() {
    return this.running;
  }

  stop() {
    this.cancelToken++;
    this.running = false;
    // Release any momentary Pad FX or nudge
    [1, 2].forEach((id) => {
      const d = this.hooks.engine.decks[id];
      if (d) {
        d.setPadFx(null, false);
        d.setNudge(1.0);
      }
    });
    document.querySelectorAll('.demo-ghost-active').forEach((el) => el.classList.remove('demo-ghost-active'));
    this.hooks.onFinish?.(true);
  }

  async wait(ms, token) {
    const start = performance.now();
    while (performance.now() - start < ms) {
      if (token !== this.cancelToken) throw new Error('CANCELLED');
      await new Promise((r) => setTimeout(r, 20));
    }
  }

  async animateValue(from, to, durationMs, onStep, token) {
    const start = performance.now();
    while (true) {
      if (token !== this.cancelToken) throw new Error('CANCELLED');
      const p = Math.min(1, (performance.now() - start) / durationMs);
      // Smooth easeInOutCubic
      const eased = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
      onStep(from + (to - from) * eased);
      if (p >= 1) break;
      await new Promise((r) => requestAnimationFrame(r));
    }
  }

  flashElement(selector, durationMs = 700) {
    const el = document.querySelector(selector);
    if (!el) return;
    el.classList.add('demo-ghost-active');
    setTimeout(() => el.classList.remove('demo-ghost-active'), durationMs);
  }

  narrate(text) {
    this.hooks.onNarration?.(text);
  }

  ensureDeckLoaded(deckId, preferredIndex = 0) {
    const { engine, state, loadTrackToDeck } = this.hooks;
    if (!engine.decks[deckId]?.track && state.library[preferredIndex]) {
      loadTrackToDeck(state.library[preferredIndex].id, deckId);
    }
  }

  getKnob(deckId, param) {
    return document.querySelector(`.knob-wrap[data-deck="${deckId}"][data-param="${param}"]`);
  }

  async playLessonDemo(lessonId) {
    this.stop();
    const token = ++this.cancelToken;
    this.running = true;
    const { engine, state, applyKnobParam, setCrossfaderUI, setFaderUI, setTempoUI, setSmartFaderUI, setSmartCfxUI, setBeatFxUI, setPadMode, renderPerformancePads } = this.hooks;

    engine.ensureResumed();

    try {
      // Ensure Deck 1 has a track loaded
      this.ensureDeckLoaded(1, 0);

      switch (lessonId) {
        // ==================== BEGINNER ====================
        case 'beg-1': {
          this.narrate('🎬 프로 시연: Deck 1의 PLAY 버튼을 눌러 비트를 시작할게. 상단 파형의 빨간 마디선을 잘 봐!');
          setCrossfaderUI(-1);
          setFaderUI(1, 0.85);
          this.flashElement('#play-1', 900);
          engine.decks[1].seek(0);
          engine.decks[1].play();
          await this.wait(3600, token);
          break;
        }

        case 'beg-2': {
          this.narrate('🎬 프로 시연: 재생 중 CUE를 눌러 시작점으로 돌아간 뒤, 박자에 맞춰 "쿵-쿵-쿵" 큐 탭핑을 보여줄게!');
          setCrossfaderUI(-1);
          setFaderUI(1, 0.85);
          engine.decks[1].seek(0);
          engine.decks[1].play();
          await this.wait(1800, token);

          this.narrate('🎬 CUE 클릭! 즉시 멈추며 시작점(00:00)으로 복귀!');
          this.flashElement('#cue-1', 600);
          engine.decks[1].cuePress();
          engine.decks[1].cueRelease();
          await this.wait(600, token);

          this.narrate('🎬 이제 프로의 "큐 탭핑" — 1, 2, 3번 톡톡 치고 4박자에 PLAY!');
          for (let i = 0; i < 3; i++) {
            this.flashElement('#cue-1', 280);
            engine.decks[1].cuePress();
            await this.wait(220, token);
            engine.decks[1].cueRelease();
            await this.wait(260, token);
          }
          this.flashElement('#play-1', 700);
          engine.decks[1].play();
          await this.wait(2000, token);
          break;
        }

        case 'beg-3': {
          this.narrate('🎬 프로 시연: Deck 1 재생 중 LOW EQ를 왼쪽 끝까지 깎아볼게. 킥과 베이스가 싹 사라지는 걸 들어봐!');
          setCrossfaderUI(-1);
          setFaderUI(1, 0.85);
          const low1 = this.getKnob(1, 'eq-low');
          applyKnobParam(low1, 0);
          if (!engine.decks[1].isPlaying) engine.decks[1].play();
          await this.wait(1200, token);

          this.flashElement('.knob-wrap[data-deck="1"][data-param="eq-low"]', 2200);
          await this.animateValue(0, -1, 1400, (v) => applyKnobParam(low1, v), token);
          this.narrate('🎬 들리지? 저음이 싹 비었어! 이제 박자에 맞춰 12시로 탁 올려서 베이스를 복구할게!');
          await this.wait(1800, token);

          await this.animateValue(-1, 0, 350, (v) => applyKnobParam(low1, v), token);
          await this.wait(1400, token);
          break;
        }

        case 'beg-4': {
          this.narrate('🎬 프로 시연: 추천 곡을 Deck 2에 올리고, BEAT SYNC로 두 곡의 박자를 하나로 합쳐볼게!');
          setSmartFaderUI(false);
          setCrossfaderUI(0);
          setFaderUI(1, 0.85);
          setFaderUI(2, 0.85);
          if (!engine.decks[1].isPlaying) engine.decks[1].play();
          await this.wait(900, token);

          this.ensureDeckLoaded(2, 1);
          this.flashElement('#sync-2', 900);
          engine.decks[2].syncTo(engine.decks[1]);
          setTempoUI(2, engine.decks[2].tempoPercent);
          document.getElementById('sync-2')?.classList.add('active');
          this.narrate('🎬 BEAT SYNC 완료! BPM이 똑같아졌어. 이제 Deck 2 PLAY!');
          await this.wait(700, token);

          this.flashElement('#play-2', 900);
          engine.decks[2].play();
          engine.decks[2].syncTo(engine.decks[1]);
          await this.wait(3200, token);
          break;
        }

        case 'beg-5': {
          this.narrate('🎬 프로 시연: SMART FADER를 켜고 크로스페이더만 왼쪽→오른쪽으로 천천히 넘겨볼게!');
          this.ensureDeckLoaded(2, 1);
          setCrossfaderUI(-1);
          setFaderUI(1, 0.85);
          setFaderUI(2, 0.85);
          if (!engine.decks[1].isPlaying) engine.decks[1].play();
          if (!engine.decks[2].isPlaying) {
            engine.decks[2].syncTo(engine.decks[1]);
            engine.decks[2].play();
          }
          await this.wait(700, token);

          this.flashElement('#btn-smart-fader', 900);
          setSmartFaderUI(true);
          await this.wait(600, token);

          this.narrate('🎬 크로스페이더 이동 중... BPM·베이스 스왑·에코가 자동으로 섞이는 소리를 들어봐!');
          this.flashElement('#crossfader', 3600);
          await this.animateValue(-1, 1, 3400, (v) => setCrossfaderUI(v), token);
          await this.wait(1200, token);
          // Reset back to left so student can practice cleanly
          setCrossfaderUI(-0.8);
          break;
        }

        // ==================== INTERMEDIATE ====================
        case 'int-1': {
          this.narrate('🎬 프로 시연 (수동 베이스 스왑): Smart Fader를 끄고, CH 2 LOW를 먼저 깎은 채로 두 곡을 겹쳐볼게!');
          this.ensureDeckLoaded(2, 1);
          setSmartFaderUI(false);
          setCrossfaderUI(0);
          setFaderUI(1, 0.85);
          setFaderUI(2, 0.85);
          const low1 = this.getKnob(1, 'eq-low');
          const low2 = this.getKnob(2, 'eq-low');
          applyKnobParam(low1, 0);
          applyKnobParam(low2, -1);

          if (!engine.decks[1].isPlaying) engine.decks[1].play();
          engine.decks[2].syncTo(engine.decks[1]);
          if (!engine.decks[2].isPlaying) engine.decks[2].play();
          this.flashElement('.knob-wrap[data-deck="2"][data-param="eq-low"]', 1500);
          await this.wait(2200, token);

          this.narrate('🎬 지금이야! 원, 투, 쓰리, 포 — 베이스 스왑!! (CH 1 LOW 깎고 CH 2 LOW 12시로 탁!)');
          this.flashElement('.knob-wrap[data-deck="1"][data-param="eq-low"]', 1200);
          this.flashElement('.knob-wrap[data-deck="2"][data-param="eq-low"]', 1200);
          await this.animateValue(0, 1, 320, (p) => {
            applyKnobParam(low1, -p);
            applyKnobParam(low2, -1 + p);
          }, token);
          await this.wait(2500, token);
          // Restore neutral for practice
          applyKnobParam(low1, 0);
          applyKnobParam(low2, 0);
          break;
        }

        case 'int-2': {
          this.narrate('🎬 프로 시연 (Smart CFX 빌드업): SMART CFX를 켜고 노브를 오른쪽으로 쭉 올려 텐션을 끌어올릴게!');
          setCrossfaderUI(-1);
          setFaderUI(1, 0.85);
          if (!engine.decks[1].isPlaying) engine.decks[1].play();
          const cfx1 = this.getKnob(1, 'cfx');
          applyKnobParam(cfx1, 0);

          this.flashElement('#btn-smart-cfx', 800);
          setSmartCfxUI(true);
          await this.wait(600, token);

          this.flashElement('.knob-wrap[data-deck="1"][data-param="cfx"]', 2600);
          await this.animateValue(0, 0.82, 2400, (v) => applyKnobParam(cfx1, v), token);
          this.narrate('🎬 텐션 최고조!! 자, 드롭 첫 박에 12시로 탁 풀기!!');
          await this.wait(500, token);
          applyKnobParam(cfx1, 0);
          this.flashElement('.knob-wrap[data-deck="1"][data-param="cfx"]', 600);
          await this.wait(1800, token);
          break;
        }

        case 'int-3': {
          this.narrate('🎬 프로 시연 (Auto Loop 쪼개기): 4박 → 2박 → 1박 → 1/2박으로 쪼개며 클럽 빌드업을 만들어볼게!');
          setCrossfaderUI(-1);
          setFaderUI(1, 0.85);
          if (!engine.decks[1].isPlaying) engine.decks[1].play();
          await this.wait(600, token);

          this.flashElement('[data-action="loop"][data-deck="1"]', 900);
          engine.decks[1].setBeatLoop(4);
          renderPerformancePads(1);
          this.narrate('🎬 4 BEAT 루프 시작!');
          await this.wait(1800, token);

          this.flashElement('[data-action="loop-half"][data-deck="1"]', 700);
          engine.decks[1].setBeatLoop(2);
          renderPerformancePads(1);
          this.narrate('🎬 1/2X → 2박자로 압축!');
          await this.wait(1100, token);

          this.flashElement('[data-action="loop-half"][data-deck="1"]', 700);
          engine.decks[1].setBeatLoop(1);
          renderPerformancePads(1);
          this.narrate('🎬 한 번 더 1/2X → 1박자 빌드업!');
          await this.wait(950, token);

          this.flashElement('[data-action="loop-half"][data-deck="1"]', 600);
          engine.decks[1].setBeatLoop(0.5);
          renderPerformancePads(1);
          this.narrate('🎬 1/2박자 폭발 직전!! EXIT으로 탈출!');
          await this.wait(850, token);

          this.flashElement('[data-action="loop-exit"][data-deck="1"]', 800);
          engine.decks[1].exitLoop();
          renderPerformancePads(1);
          await this.wait(1500, token);
          break;
        }

        case 'int-4': {
          this.narrate('🎬 프로 시연 (에코 아웃): BEAT FX ECHO를 켜고 CH 1 페이더를 스르륵 내려 여운을 남길게!');
          setCrossfaderUI(-1);
          setFaderUI(1, 0.88);
          if (!engine.decks[1].isPlaying) engine.decks[1].play();
          await this.wait(800, token);

          this.flashElement('#btn-beat-fx-on', 900);
          setBeatFxUI({ type: 'echo', channel: 'master', depth: 0.72, on: true });
          await this.wait(900, token);

          this.narrate('🎬 페이더를 내리면 메아리만 은은하게 남으며 프로처럼 퇴장해!');
          this.flashElement('#fader-1', 1600);
          await this.animateValue(0.88, 0.0, 1100, (v) => setFaderUI(1, v), token);
          await this.wait(2200, token);
          // Restore fader & FX off so student can try cleanly
          setFaderUI(1, 0.85);
          setBeatFxUI({ on: false });
          break;
        }

        case 'int-5': {
          this.narrate('🎬 프로 시연 (분위기 업 하모닉 선곡): "🔥 분위기 업"을 누르고 추천 1위 곡으로 에너지를 끌어올릴게!');
          const btn = document.querySelector('[data-match-mode="buildup"]');
          this.flashElement('[data-match-mode="buildup"]', 1000);
          btn?.click();
          await this.wait(1000, token);

          const topLoad2 = document.querySelector('.load-btn.d2');
          if (topLoad2) {
            this.flashElement('.load-btn.d2', 1000);
            topLoad2.click();
          }
          await this.wait(800, token);
          if (!engine.decks[1].isPlaying) engine.decks[1].play();
          engine.decks[2].syncTo(engine.decks[1]);
          engine.decks[2].play();
          setCrossfaderUI(0);
          this.narrate('🎬 들어봐! 키와 BPM이 완벽히 맞으면서 에너지가 한 단계 확 올라갔지?');
          await this.wait(2600, token);
          break;
        }

        // ==================== ADVANCED ====================
        case 'adv-1': {
          this.narrate('🎬 프로 시연 (Hot Cue 저글링): 패드 1번·2번에 포인트를 찍고 리듬감 있게 점프해 볼게!');
          setCrossfaderUI(-1);
          setFaderUI(1, 0.85);
          setPadMode(1, 'hotcue');
          engine.decks[1].hotCues[0] = 0;
          engine.decks[1].hotCues[1] = 4 * (60 / (engine.decks[1].track?.bpm || 124));
          renderPerformancePads(1);
          engine.decks[1].play();
          await this.wait(600, token);

          const beatMs = (60 / (engine.decks[1].track?.bpm || 124)) * 1000;
          const pattern = [0, 0, 1, 0, 1, 1, 0];
          for (const idx of pattern) {
            this.flashElement(`#pads-1 .perf-pad[data-index="${idx}"]`, 320);
            engine.decks[1].triggerHotCue(idx);
            await this.wait(beatMs, token);
          }
          await this.wait(900, token);
          break;
        }

        case 'adv-2': {
          this.narrate('🎬 프로 시연 (Pad FX 원터치 브레이크): PAD FX 모드에서 ECHO 1/4과 VINYL BRAKE를 쳐볼게!');
          setCrossfaderUI(-1);
          setFaderUI(1, 0.85);
          if (!engine.decks[1].isPlaying) engine.decks[1].play();
          setPadMode(1, 'padfx');
          await this.wait(600, token);

          this.narrate('🎬 ECHO 1/4 홀드!');
          this.flashElement('#pads-1 .perf-pad[data-index="1"]', 950);
          engine.decks[1].setPadFx('echo-quarter', true);
          await this.wait(950, token);
          engine.decks[1].setPadFx(null, false);
          await this.wait(700, token);

          this.narrate('🎬 VINYL BRAKE 짧게 쳤다가 탁 놓기!');
          this.flashElement('#pads-1 .perf-pad[data-index="4"]', 750);
          engine.decks[1].setPadFx('vinyl-brake', true);
          await this.wait(750, token);
          engine.decks[1].setPadFx(null, false);
          await this.wait(1200, token);
          break;
        }

        case 'adv-3': {
          this.narrate('🎬 프로 시연 (수동 BPM & 피치 벤드): SYNC 없이 TEMPO 슬라이더와 BEND 버튼으로 직접 박자를 맞출게!');
          this.ensureDeckLoaded(2, 1);
          setCrossfaderUI(1);
          setFaderUI(2, 0.85);
          if (!engine.decks[2].isPlaying) engine.decks[2].play();
          await this.wait(600, token);

          this.flashElement('#tempo-2', 1600);
          await this.animateValue(0, 4.5, 1300, (v) => setTempoUI(2, v), token);
          this.narrate('🎬 이제 BEND + 버튼으로 박자를 살짝 밀어 정렬하기!');
          this.flashElement('[data-action="nudge-fwd"][data-deck="2"]', 600);
          engine.decks[2].setNudge(1.06);
          await this.wait(450, token);
          engine.decks[2].setNudge(1.0);
          await this.wait(1000, token);
          setTempoUI(2, 0);
          break;
        }

        case 'adv-4': {
          this.narrate('🎬 프로 시연 (조그휠 베이비 스크래치): 조그휠을 앞뒤로 리듬감 있게 쓱-쓱 문질러 볼게!');
          setCrossfaderUI(-1);
          setFaderUI(1, 0.85);
          if (!engine.decks[1].isPlaying) engine.decks[1].play();
          this.flashElement('#jog-1', 2600);

          const strokes = [0.22, -0.22, 0.25, -0.25, 0.18, -0.18, 0.3];
          for (const delta of strokes) {
            await this.animateValue(0, 1, 210, () => {
              engine.decks[1].jogScratch(delta * 0.08);
              state.jogAngle[1] += delta * 26;
            }, token);
          }
          await this.wait(900, token);
          break;
        }

        case 'adv-5': {
          this.narrate('🎬 프로 시연 (헤드라이너 피날레): SAMPLER 모드에서 RISER로 텐션 올리고 SUB DROP + AIRHORN 폭발!');
          setCrossfaderUI(-1);
          setFaderUI(1, 0.85);
          if (!engine.decks[1].isPlaying) engine.decks[1].play();
          setPadMode(1, 'sampler');
          await this.wait(500, token);

          this.flashElement('#pads-1 .perf-pad[data-index="3"]', 1100);
          engine.triggerSample(3); // Riser
          await this.wait(1150, token);

          this.narrate('🎬 드롭 폭발!! SUB DROP + AIRHORN!! 🔥');
          this.flashElement('#pads-1 .perf-pad[data-index="2"]', 600);
          this.flashElement('#pads-1 .perf-pad[data-index="0"]', 600);
          engine.triggerSample(2); // Sub Drop
          engine.triggerSample(0); // Airhorn
          await this.wait(1400, token);
          break;
        }

        // ==================== K-POP MIXING SPECIAL ====================
        case 'kpop-1': {
          this.narrate('🎬 K-POP 프로 시연 (짧은 인트로 루프): Pink Horizon을 올리고 4박 루프로 인트로 시간을 벌어볼게!');
          this.hooks.loadTrackToDeck('demo-kpop-pink', 1);
          setCrossfaderUI(-1);
          setFaderUI(1, 0.88);
          engine.decks[1].seek(0);
          engine.decks[1].play();
          await this.wait(1000, token);

          this.flashElement('[data-action="loop"][data-deck="1"]', 1400);
          engine.decks[1].setBeatLoop(4);
          renderPerformancePads(1);
          this.narrate('🎬 4 BEAT 루프 ON! 이제 짧은 K-POP 인트로도 무한정 여유가 생겼어!');
          await this.wait(2600, token);

          this.narrate('🎬 박자 맞았으니 EXIT으로 루프 탈출 → 본곡 진입!');
          this.flashElement('[data-action="loop-exit"][data-deck="1"]', 800);
          engine.decks[1].exitLoop();
          renderPerformancePads(1);
          await this.wait(1600, token);
          break;
        }

        case 'kpop-2': {
          this.narrate('🎬 K-POP 프로 시연 (MID 보컬 스왑): Pink Horizon과 Starlight Pop을 겹치되, CH 2 MID를 깎아 보컬 충돌을 막아볼게!');
          this.hooks.loadTrackToDeck('demo-kpop-pink', 1);
          this.hooks.loadTrackToDeck('demo-kpop-starlight', 2);
          setSmartFaderUI(false);
          setCrossfaderUI(0);
          setFaderUI(1, 0.85);
          setFaderUI(2, 0.85);
          const mid1 = this.getKnob(1, 'eq-mid');
          const mid2 = this.getKnob(2, 'eq-mid');
          applyKnobParam(mid1, 0);
          applyKnobParam(mid2, -0.95);

          engine.decks[1].seek(16);
          engine.decks[1].play();
          engine.decks[2].seek(16);
          engine.decks[2].syncTo(engine.decks[1]);
          engine.decks[2].play();
          this.flashElement('.knob-wrap[data-deck="2"][data-param="eq-mid"]', 1600);
          await this.wait(2200, token);

          this.narrate('🎬 마디 끝! 지금 MID 보컬 스왑!! (CH 1 보컬 빼고 CH 2 보컬 12시로 탁!)');
          this.flashElement('.knob-wrap[data-deck="1"][data-param="eq-mid"]', 1200);
          this.flashElement('.knob-wrap[data-deck="2"][data-param="eq-mid"]', 1200);
          await this.animateValue(0, 1, 380, (p) => {
            applyKnobParam(mid1, -p * 0.95);
            applyKnobParam(mid2, -0.95 + p * 0.95);
          }, token);
          await this.wait(2400, token);
          applyKnobParam(mid1, 0);
          applyKnobParam(mid2, 0);
          break;
        }

        case 'kpop-3': {
          this.narrate('🎬 K-POP 프로 시연 (후렴 Hot Cue 퀵 믹싱): 지루한 벌스 건너뛰고 드롭(후렴)으로 바로 점프!');
          this.hooks.loadTrackToDeck('demo-kpop-seoulfire', 1);
          setCrossfaderUI(-1);
          setFaderUI(1, 0.88);
          setPadMode(1, 'hotcue');
          const beatSec = 60 / 126;
          // Drop 1 starts at bar 32 (128 beats)
          engine.decks[1].hotCues[0] = 32 * 4 * beatSec;
          renderPerformancePads(1);
          engine.decks[1].seek(0);
          engine.decks[1].play();
          await this.wait(1500, token);

          this.narrate('🎬 3, 2, 1 — 후렴 Hot Cue 1번 점프!! 🔥');
          this.flashElement('#pads-1 .perf-pad[data-index="0"]', 900);
          engine.decks[1].triggerHotCue(0);
          await this.wait(2600, token);
          break;
        }

        case 'kpop-4': {
          this.narrate('🎬 K-POP 프로 시연 (128→118 BPM 점프): Pink Horizon(128)에서 Midnight Gangnam(118)으로 Smart Fader 전환!');
          this.hooks.loadTrackToDeck('demo-kpop-pink', 1);
          this.hooks.loadTrackToDeck('demo-kpop-gangnam', 2);
          setCrossfaderUI(-1);
          setFaderUI(1, 0.85);
          setFaderUI(2, 0.85);
          engine.decks[1].seek(16);
          engine.decks[1].play();
          engine.decks[2].seek(16);
          engine.decks[2].play();
          await this.wait(800, token);

          this.flashElement('#btn-smart-fader', 900);
          setSmartFaderUI(true);
          await this.wait(500, token);

          this.narrate('🎬 128 BPM → 118 BPM으로 자연스럽게 감속하며 전환되는 걸 들어봐!');
          this.flashElement('#crossfader', 3600);
          await this.animateValue(-1, 1, 3500, (v) => setCrossfaderUI(v), token);
          await this.wait(1400, token);
          setCrossfaderUI(-0.8);
          break;
        }

        case 'kpop-5': {
          this.narrate('🎬 K-POP 프로 시연 (떼창 드롭 피날레): Seoul Fire에 Smart CFX로 텐션 올리고 AIRHORN 폭발!');
          this.hooks.loadTrackToDeck('demo-kpop-seoulfire', 1);
          setCrossfaderUI(-1);
          setFaderUI(1, 0.88);
          const cfx1 = this.getKnob(1, 'cfx');
          applyKnobParam(cfx1, 0);
          engine.decks[1].seek(28 * 4 * (60 / 126));
          engine.decks[1].play();
          setSmartCfxUI(true);
          setPadMode(1, 'sampler');
          await this.wait(500, token);

          this.flashElement('.knob-wrap[data-deck="1"][data-param="cfx"]', 2200);
          await this.animateValue(0, 0.8, 2100, (v) => applyKnobParam(cfx1, v), token);
          this.narrate('🎬 드롭 순간 12시 복귀 + AIRHORN 발사!! 💜🔥');
          applyKnobParam(cfx1, 0);
          this.flashElement('#pads-1 .perf-pad[data-index="0"]', 700);
          engine.triggerSample(0);
          await this.wait(2200, token);
          break;
        }
      }

      if (token === this.cancelToken) {
        this.running = false;
        this.hooks.onFinish?.(false);
      }
    } catch (err) {
      if (err.message !== 'CANCELLED') {
        console.error('Demo performer error:', err);
      }
      this.running = false;
    }
  }
}
