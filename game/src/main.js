// Boot and the one loop: input is read every frame, the expedition advances in fixed 1/60 s
// steps (several in a slow frame, none in a fast one), and the renderer paints what is
// there. The game moves between four screens: title, play, paused and expedition over.
//
// ?seed=N fixes the star system. ?shot=start|play|land|end (with &seed=N) stages that scene
// instead of running the loop, paints it twice and sets window.__shotReady for a screenshot.
import { BEST_KEY, STEP } from './config.js';
import { createExpedition } from './expedition.js';
import { ACTION_CONFIRM, ACTION_MUTE, ACTION_PAUSE, ACTION_SCAN, createInput } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const expeditionApi = createExpedition(seed);
const renderer = createRenderer(canvas);

// Debug hooks for automated playtests: a read-only snapshot of the expedition. Shot mode
// stages the scene first, so the same hook reads the staged state there too.
window.__debug = {
  state() {
    const view = expeditionApi.view();
    const missions = view.missions.state();
    return {
      fuel: Math.round(view.ship.fuel * 10) / 10,
      hull: Math.round(view.ship.hull),
      shipX: Math.round(view.ship.x),
      shipY: Math.round(view.ship.y),
      docked: view.ship.docked !== null,
      dockedPlanet: view.ship.docked === null ? null : view.ship.docked.name,
      ore: missions.ore,
      data: missions.data,
      score: missions.score,
      surveyed: missions.surveyed,
      discoveries: missions.discoveries,
      log: view.scanner.log.slice(),
      timeLeft: Math.round(view.timeLeft),
      over: view.over,
      won: view.won,
    };
  },
};

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function createAudio() {
  let ctx = null;
  let muted = false;

  function ensureContext() {
    if (muted) return null;
    try {
      if (ctx === null) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        ctx = new AudioCtx();
      }
      if (ctx.state === 'suspended') ctx.resume();
      return ctx;
    } catch {
      return null;
    }
  }

  function tone(freq, duration, type = 'sine', volume = 0.06, delay = 0, slideTo = null) {
    const ac = ensureContext();
    if (ac === null) return;
    try {
      const start = ac.currentTime + delay;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, start);
      if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(slideTo, start + duration);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(volume, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(start);
      osc.stop(start + duration + 0.02);
    } catch {
      // Audio playback is optional; ignore browser restriction errors.
    }
  }

  function play(event) {
    if (event === 'scanStart') tone(520, 0.14, 'sine', 0.05, 0, 760);
    else if (event === 'scanDone') { tone(660, 0.1, 'triangle', 0.06, 0); tone(990, 0.16, 'triangle', 0.06, 0.08); }
    else if (event === 'dock') tone(260, 0.14, 'sine', 0.05, 0, 390);
    else if (event === 'mine') { tone(440, 0.09, 'triangle', 0.06, 0); tone(587, 0.14, 'triangle', 0.06, 0.07); }
    else if (event === 'hit') tone(140, 0.22, 'sawtooth', 0.07, 0, 55);
    else if (event === 'rescue') { tone(392, 0.12, 'sine', 0.05, 0); tone(523, 0.18, 'sine', 0.05, 0.1); }
    else if (event === 'mission') { tone(523, 0.1, 'triangle', 0.06, 0); tone(659, 0.1, 'triangle', 0.06, 0.08); tone(784, 0.2, 'triangle', 0.07, 0.16); }
    else if (event === 'win') { tone(523, 0.12, 'triangle', 0.07, 0); tone(659, 0.12, 'triangle', 0.07, 0.1); tone(784, 0.12, 'triangle', 0.07, 0.2); tone(1046, 0.3, 'triangle', 0.08, 0.3); }
    else if (event === 'lose') { tone(240, 0.18, 'sawtooth', 0.06, 0, 140); tone(160, 0.28, 'sawtooth', 0.06, 0.16, 85); }
  }

  function toggleMute() {
    muted = !muted;
    return muted;
  }

  return { play, toggleMute, isMuted: () => muted };
}

function runShot(name) {
  const scene = stageShot(name, expeditionApi);
  let painted = 0;
  function paint() {
    renderer.draw(expeditionApi.view(), scene.screen, scene.best, false);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  const audio = createAudio();
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let idleTime = 0;
  let overLock = 0;
  let last = performance.now();

  // Screen readers (and anyone watching the page's text) hear the screen changes and finds.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    expeditionApi.reset();
    accumulator = 0;
    overLock = 0;
    screen = SCREEN_PLAY;
    announce('Chuyến thám hiểm bắt đầu. Khảo sát các hành tinh, quét dị thường, coi chừng nhiên liệu.');
  }

  function endGame() {
    screen = SCREEN_OVER;
    overLock = 0.6;
    const score = expeditionApi.expedition.missions.state().score;
    if (score > best) {
      best = score;
      saveBest(best);
    }
    announce(expeditionApi.expedition.won
      ? `Thám hiểm hoàn thành! Điểm ${score}. Kỷ lục ${best}.`
      : expeditionApi.expedition.endReason === 'hull'
        ? `Tàu đã hỏng. Điểm ${score}. Kỷ lục ${best}.`
        : `Hết thời gian. Điểm ${score}. Kỷ lục ${best}.`);
  }

  /** A click on a planet or anomaly locks it as the route target; anywhere else clears it. */
  function handleClick() {
    const rawClick = input.takeClick();
    if (rawClick === null || screen !== SCREEN_PLAY) return;
    const click = renderer.toField(rawClick.x, rawClick.y);
    const { system } = expeditionApi.expedition;
    let target = null;
    let bestDistance = Infinity;
    for (const planet of system.planets) {
      const dist = Math.hypot(planet.x - click.x, planet.y - click.y) - planet.radius;
      if (dist < 30 && dist < bestDistance) {
        bestDistance = dist;
        target = planet;
      }
    }
    for (const anomaly of system.anomalies) {
      if (anomaly.found) continue;
      const dist = Math.hypot(anomaly.x - click.x, anomaly.y - click.y);
      if (dist < 40 && dist < bestDistance) {
        bestDistance = dist;
        target = anomaly;
      }
    }
    expeditionApi.expedition.target = target;
    if (target !== null) announce(`Mục tiêu: ${target.name ?? 'Dị thường'}.`);
  }

  function handleActions() {
    const actions = input.takeActions();
    handleClick();
    if (actions & ACTION_MUTE) {
      const nowMuted = audio.toggleMute();
      announce(nowMuted ? 'Đã tắt âm thanh.' : 'Đã bật âm thanh.');
    }
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || (screen === SCREEN_OVER && overLock <= 0))) {
      startGame();
    } else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Tạm dừng.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Tiếp tục thám hiểm.');
    }
    return actions;
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const delta = Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    if (overLock > 0) overLock = Math.max(0, overLock - delta);
    accumulator += delta;
    const actions = handleActions();
    if (screen === SCREEN_PLAY) {
      const direction = input.direction();
      let scanQueued = Boolean(actions & ACTION_SCAN);
      while (accumulator >= STEP && screen === SCREEN_PLAY) {
        const ended = expeditionApi.step(STEP, direction, scanQueued);
        scanQueued = false;
        accumulator -= STEP;
        for (const event of expeditionApi.expedition.events) audio.play(event);
        if (ended) {
          endGame();
          break;
        }
      }
    } else {
      accumulator = 0;
      if (screen === SCREEN_TITLE) idleTime += delta;
    }
    const view = expeditionApi.view();
    if (screen === SCREEN_TITLE) view.time = idleTime;
    renderer.draw(view, screen, best, audio.isMuted());
  }

  // Leaving the tab pauses a running game rather than letting the clock run out unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Tạm dừng.');
    }
  });

  announce('Khám phá Tinh Vân. Nhấn Space hoặc click để bắt đầu.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
