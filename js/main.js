import { createInput } from "./input.js";
import {
  collideWithRocks,
  collectFlags,
  createCollectibles,
  resetCollectibles,
  updateCollectibleAnimations,
} from "./collectibles.js";
import { createPlayer, resetPlayer, updatePlayer } from "./player.js";
import { SEGMENT_LENGTH, TRACK_LENGTH, getRoadCurveAt } from "./road.js";
import { renderScene } from "./renderer.js";

const canvas = document.querySelector("#game-canvas");
const gameFrame = document.querySelector(".game-frame");
const scoreElement = document.querySelector("#score");
const lapTimerElement = document.querySelector("#lap-timer");
const messageElement = document.querySelector("#game-message");
const pickupMessageElement = document.querySelector("#pickup-message");
const context = canvas?.getContext("2d");
const input = createInput();
const backgroundMusic = new Audio("assets/audio/sunbuggy-sprint.mp3");
const AudioContextClass = window.AudioContext || window.webkitAudioContext;

const BASE_VIEWPORT_WIDTH = 960;
const BASE_VIEWPORT_HEIGHT = 540;

// Viewport state for responsive fullscreen rendering
let viewportState = {
  width: BASE_VIEWPORT_WIDTH,
  height: BASE_VIEWPORT_HEIGHT,
  scale: 1,
  dpr: window.devicePixelRatio || 1,
};

if (!canvas || !context || !scoreElement || !lapTimerElement || !messageElement || !pickupMessageElement || !gameFrame) {
  throw new Error("Flag Rush Racer could not find its required DOM elements.");
}

/**
 * Calculate and apply viewport sizing for fullscreen, fit-height rendering.
 * Road and sky always remain fully visible (no vertical clipping).
 * Horizontal width expands to show more landscape/mountains at wider aspect ratios.
 * DPR is factored in to ensure sharp rendering on high-DPI displays.
 */
function setupViewport() {
  const dpr = window.devicePixelRatio || 1;
  const windowWidth = window.innerWidth;
  const windowHeight = window.innerHeight;

  // Scale based on height: this ensures road and sky are always fully visible.
  const heightScale = windowHeight / BASE_VIEWPORT_HEIGHT;

  // Canvas uses full window dimensions (physical size with DPR).
  const physicalWidth = Math.round(windowWidth * dpr);
  const physicalHeight = Math.round(windowHeight * dpr);

  canvas.width = physicalWidth;
  canvas.height = physicalHeight;
  canvas.style.width = `${windowWidth}px`;
  canvas.style.height = `${windowHeight}px`;

  // Update viewport state for rendering.
  // logicalWidth and logicalHeight are the dimensions the renderer will use
  // (after DPR scaling is applied by context.scale in renderScene).
  viewportState = {
    width: windowWidth,
    height: windowHeight,
    scale: heightScale,
    dpr: dpr,
  };

  return viewportState;
}

/**
 * Apply CSS layout for fullscreen fit-height rendering.
 * Canvas is displayed at full viewport size without transforms.
 */
function applyViewportLayout() {
  gameFrame.style.width = "100vw";
  gameFrame.style.height = "100vh";
  gameFrame.style.transform = "none";
  gameFrame.style.position = "fixed";
  gameFrame.style.top = "0";
  gameFrame.style.left = "0";
}
const MAX_DELTA_TIME = 0.05;
const GAME_STATES = {
  menu: "menu",
  playing: "playing",
  paused: "paused",
  gameover: "gameover",
};
const GAMEOVER_OFFROAD_LIMIT = 1.1;
const GAMEOVER_OFFROAD_DURATION = 0.85;
const PICKUP_MESSAGE_DURATION = 1;
const PICKUP_MESSAGE_RISE_SCALE = 0.04;
const BACKGROUND_CURVE_SHIFT_FACTOR = 0.82;
const MUSIC_MIN_PLAYBACK_RATE = 0.78;
const MUSIC_MAX_PLAYBACK_RATE = 1.32;
const PLAYER_MIN_SPEED = 1000;
const PLAYER_BASE_SPEED = 5000;
const PLAYER_MAX_SPEED = 8200;
const PLAYER_ACCELERATION = 4100;
const PLAYER_BRAKE_DECELERATION = 5400;
const PLAYER_COAST_DECELERATION = 520;
const CURVE_LOOKAHEAD_DISTANCE = SEGMENT_LENGTH * 1.5;
const CURVE_LOOKAHEAD_BLEND = 0.34;
const OFFROAD_SPEED_FACTOR = 0.82;
const ROCK_STEERING_LOCK_DURATION = 0.52;
const ROCK_THROW_LATERAL_SPEED = 1.125;
const LAP_TIMER_START_SECONDS = 30;
const START_LINE_SEGMENT_OFFSET = 16;
const UI_MESSAGE_TEXT = {
  menu: "Press Enter to Start",
  paused: "Paused - Press Escape to Resume",
  gameover: "Game Over - Press Enter to Restart",
};
const SFX_BRAKE_GAIN_MIN = 0.11;
const SFX_BRAKE_GAIN_MAX = 0.22;
const SFX_BRAKE_FILTER_MIN = 780;
const SFX_BRAKE_FILTER_MAX = 1700;
const SFX_BRAKE_SQUEAL_GAIN_MIN = 0.0015;
const SFX_BRAKE_SQUEAL_GAIN_MAX = 0.028;
const SFX_BRAKE_SQUEAL_FREQ_MIN = 980;
const SFX_BRAKE_SQUEAL_FREQ_MAX = 1780;
const SFX_ROCK_IMPACT_GAIN_MIN = 0.28;
const SFX_ROCK_IMPACT_GAIN_MAX = 0.58;
const SFX_ROCK_IMPACT_NOISE_FREQ_MIN = 1300;
const SFX_ROCK_IMPACT_NOISE_FREQ_MAX = 2900;
const SFX_ROCK_IMPACT_THUMP_FREQ_MIN = 74;
const SFX_ROCK_IMPACT_THUMP_FREQ_MAX = 142;
const SFX_ROCK_IMPACT_CLANG_FREQ_MIN = 1780;
const SFX_ROCK_IMPACT_CLANG_FREQ_MAX = 2620;

const audio = {
  context: null,
  masterGain: null,
  brakeSource: null,
  brakeFilter: null,
  brakeGain: null,
  brakeSquealOscillator: null,
  brakeSquealGain: null,
  impactNoiseBuffer: null,
};

const game = {
  score: 0,
  state: GAME_STATES.menu,
  roadPosition: 0,
  elapsedTime: 0,
  baseSpeed: PLAYER_BASE_SPEED,
  speed: PLAYER_BASE_SPEED,
  offroadTime: 0,
  backgroundShift: 0,
  pickupMessageText: "",
  pickupMessageTime: 0,
  steeringLockTime: 0,
  lapTimerSeconds: LAP_TIMER_START_SECONDS,
  player: createPlayer(),
  collectibles: createCollectibles(),
};

let lastFrameTime = 0;

backgroundMusic.loop = true;
backgroundMusic.preload = "auto";
backgroundMusic.volume = 0.55;

function syncBackgroundMusicSpeed() {
  const speedRatio = game.speed / game.baseSpeed;
  const playbackRate = clamp(
    1 + (speedRatio - 1) * 0.3,
    MUSIC_MIN_PLAYBACK_RATE,
    MUSIC_MAX_PLAYBACK_RATE,
  );
  backgroundMusic.playbackRate = playbackRate;
}

function playBackgroundMusic() {
  syncBackgroundMusicSpeed();
  backgroundMusic.play().catch(() => {
    // Browser autoplay guards can block playback until a direct user gesture.
  });
}

function pauseBackgroundMusic(resetPlaybackPosition = false) {
  backgroundMusic.pause();

  if (resetPlaybackPosition) {
    backgroundMusic.currentTime = 0;
  }
}

function createNoiseBuffer(context, durationSeconds) {
  const frameCount = Math.floor(context.sampleRate * durationSeconds);
  const noiseBuffer = context.createBuffer(1, frameCount, context.sampleRate);
  const data = noiseBuffer.getChannelData(0);

  for (let index = 0; index < frameCount; index += 1) {
    data[index] = Math.random() * 2 - 1;
  }

  return noiseBuffer;
}

function ensureAudioGraph() {
  if (!AudioContextClass) {
    return false;
  }

  if (audio.context) {
    return true;
  }

  const context = new AudioContextClass();
  const masterGain = context.createGain();
  const brakeFilter = context.createBiquadFilter();
  const brakeGain = context.createGain();
  const brakeSource = context.createBufferSource();
  const brakeSquealOscillator = context.createOscillator();
  const brakeSquealGain = context.createGain();

  masterGain.gain.value = 0.75;
  masterGain.connect(context.destination);

  brakeFilter.type = "bandpass";
  brakeFilter.frequency.value = SFX_BRAKE_FILTER_MIN;
  brakeFilter.Q.value = 1.3;

  brakeGain.gain.value = 0;

  brakeSource.buffer = createNoiseBuffer(context, 1.25);
  brakeSource.loop = true;
  brakeSource.connect(brakeFilter);
  brakeFilter.connect(brakeGain);
  brakeGain.connect(masterGain);
  brakeSource.start();

  brakeSquealOscillator.type = "triangle";
  brakeSquealOscillator.frequency.value = SFX_BRAKE_SQUEAL_FREQ_MIN;
  brakeSquealGain.gain.value = 0;
  brakeSquealOscillator.connect(brakeSquealGain);
  brakeSquealGain.connect(masterGain);
  brakeSquealOscillator.start();

  const impactNoiseBuffer = createNoiseBuffer(context, 0.25);

  audio.context = context;
  audio.masterGain = masterGain;
  audio.brakeSource = brakeSource;
  audio.brakeFilter = brakeFilter;
  audio.brakeGain = brakeGain;
  audio.brakeSquealOscillator = brakeSquealOscillator;
  audio.brakeSquealGain = brakeSquealGain;
  audio.impactNoiseBuffer = impactNoiseBuffer;

  return true;
}

function unlockAudio() {
  if (!ensureAudioGraph()) {
    return;
  }

  if (audio.context.state === "suspended") {
    audio.context.resume().catch(() => {
      // Resume can fail until browser accepts the user interaction.
    });
  }
}

function playFlagPickupSound(collectedPoints) {
  if (!ensureAudioGraph() || !audio.masterGain || !audio.context) {
    return;
  }

  const context = audio.context;
  const now = context.currentTime;
  const flagCount = Math.max(1, Math.round(collectedPoints / 100));
  const pitchBoost = Math.min(140, (flagCount - 1) * 45);

  const oscillator = context.createOscillator();
  const gain = context.createGain();

  oscillator.type = "triangle";
  oscillator.frequency.setValueAtTime(700 + pitchBoost, now);
  oscillator.frequency.exponentialRampToValueAtTime(1300 + pitchBoost, now + 0.16);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.24, now + 0.018);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.2);

  oscillator.connect(gain);
  gain.connect(audio.masterGain);
  oscillator.start(now);
  oscillator.stop(now + 0.22);
}

function playRockImpactSound(hitCount, impactDirection) {
  if (!ensureAudioGraph() || !audio.masterGain || !audio.context) {
    return;
  }

  const context = audio.context;
  const now = context.currentTime;
  const speedRatio = clamp(
    (game.speed - PLAYER_MIN_SPEED) / (PLAYER_MAX_SPEED - PLAYER_MIN_SPEED),
    0,
    1,
  );
  const hitScale = clamp(hitCount, 1, 3) / 3;
  const intensity = clamp(0.55 + speedRatio * 0.5 + hitScale * 0.35, 0, 1);
  const impactGain =
    SFX_ROCK_IMPACT_GAIN_MIN
    + (SFX_ROCK_IMPACT_GAIN_MAX - SFX_ROCK_IMPACT_GAIN_MIN) * intensity;
  const directionOffset = clamp(impactDirection, -1, 1);

  const thumpOscillator = context.createOscillator();
  const thumpGain = context.createGain();
  const thumpFilter = context.createBiquadFilter();

  thumpOscillator.type = "triangle";
  thumpOscillator.frequency.setValueAtTime(
    SFX_ROCK_IMPACT_THUMP_FREQ_MAX + Math.abs(directionOffset) * 8,
    now,
  );
  thumpOscillator.frequency.exponentialRampToValueAtTime(
    SFX_ROCK_IMPACT_THUMP_FREQ_MIN,
    now + 0.11,
  );

  thumpFilter.type = "lowpass";
  thumpFilter.frequency.setValueAtTime(260, now);
  thumpFilter.Q.value = 0.7;

  thumpGain.gain.setValueAtTime(0.0001, now);
  thumpGain.gain.exponentialRampToValueAtTime(impactGain * 0.94, now + 0.008);
  thumpGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);

  thumpOscillator.connect(thumpFilter);
  thumpFilter.connect(thumpGain);
  thumpGain.connect(audio.masterGain);
  thumpOscillator.start(now);
  thumpOscillator.stop(now + 0.2);

  const clangOscillatorA = context.createOscillator();
  const clangOscillatorB = context.createOscillator();
  const clangFilter = context.createBiquadFilter();
  const clangGain = context.createGain();

  clangOscillatorA.type = "square";
  clangOscillatorB.type = "square";
  clangOscillatorA.frequency.setValueAtTime(
    SFX_ROCK_IMPACT_CLANG_FREQ_MAX - Math.abs(directionOffset) * 120,
    now,
  );
  clangOscillatorB.frequency.setValueAtTime(
    SFX_ROCK_IMPACT_CLANG_FREQ_MAX * 0.74 + directionOffset * 60,
    now,
  );
  clangOscillatorA.frequency.exponentialRampToValueAtTime(
    SFX_ROCK_IMPACT_CLANG_FREQ_MIN,
    now + 0.085,
  );
  clangOscillatorB.frequency.exponentialRampToValueAtTime(
    SFX_ROCK_IMPACT_CLANG_FREQ_MIN * 0.86,
    now + 0.1,
  );

  clangFilter.type = "highpass";
  clangFilter.frequency.setValueAtTime(1450, now);
  clangFilter.Q.value = 0.95;

  clangGain.gain.setValueAtTime(0.0001, now);
  clangGain.gain.exponentialRampToValueAtTime(impactGain * 0.42, now + 0.004);
  clangGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);

  clangOscillatorA.connect(clangFilter);
  clangOscillatorB.connect(clangFilter);
  clangFilter.connect(clangGain);
  clangGain.connect(audio.masterGain);
  clangOscillatorA.start(now);
  clangOscillatorB.start(now);
  clangOscillatorA.stop(now + 0.12);
  clangOscillatorB.stop(now + 0.12);

  if (!audio.impactNoiseBuffer) {
    return;
  }

  const crunchSource = context.createBufferSource();
  const crunchFilter = context.createBiquadFilter();
  const crunchGain = context.createGain();

  crunchSource.buffer = audio.impactNoiseBuffer;
  crunchFilter.type = "highpass";
  crunchFilter.frequency.setValueAtTime(
    SFX_ROCK_IMPACT_NOISE_FREQ_MIN
    + (SFX_ROCK_IMPACT_NOISE_FREQ_MAX - SFX_ROCK_IMPACT_NOISE_FREQ_MIN) * intensity,
    now,
  );
  crunchFilter.Q.value = 0.9;

  crunchGain.gain.setValueAtTime(0.0001, now);
  crunchGain.gain.exponentialRampToValueAtTime(impactGain * 1.05, now + 0.005);
  crunchGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);

  crunchSource.connect(crunchFilter);
  crunchFilter.connect(crunchGain);
  crunchGain.connect(audio.masterGain);
  crunchSource.start(now);
  crunchSource.stop(now + 0.14);
}

function updateBrakeSound(deltaTime) {
  if (
    !audio.context
    || !audio.brakeGain
    || !audio.brakeFilter
    || !audio.brakeSquealOscillator
    || !audio.brakeSquealGain
  ) {
    return;
  }

  const isBraking = game.state === GAME_STATES.playing && input.down && !input.up;
  const speedRatio = clamp(
    (game.speed - PLAYER_MIN_SPEED) / (PLAYER_MAX_SPEED - PLAYER_MIN_SPEED),
    0,
    1,
  );
  const intensity = isBraking ? 0.35 + speedRatio * 0.65 : 0;
  const noiseWobble = Math.sin(game.elapsedTime * 24) * 85;
  const squealWobble = Math.sin(game.elapsedTime * 16) * 55;
  const squealJitter = Math.sin(game.elapsedTime * 41) * 22;
  const targetGain = intensity === 0
    ? 0
    : SFX_BRAKE_GAIN_MIN + (SFX_BRAKE_GAIN_MAX - SFX_BRAKE_GAIN_MIN) * intensity;
  const targetFrequency = intensity === 0
    ? SFX_BRAKE_FILTER_MIN
    : SFX_BRAKE_FILTER_MIN
    + (SFX_BRAKE_FILTER_MAX - SFX_BRAKE_FILTER_MIN) * intensity
    + noiseWobble;
  const squealGainTarget = intensity === 0
    ? 0
    : SFX_BRAKE_SQUEAL_GAIN_MIN
    + (SFX_BRAKE_SQUEAL_GAIN_MAX - SFX_BRAKE_SQUEAL_GAIN_MIN) * intensity;
  const squealFrequencyTarget = intensity === 0
    ? SFX_BRAKE_SQUEAL_FREQ_MIN
    : SFX_BRAKE_SQUEAL_FREQ_MIN
    + (SFX_BRAKE_SQUEAL_FREQ_MAX - SFX_BRAKE_SQUEAL_FREQ_MIN) * intensity
    + squealWobble
    + squealJitter;
  const now = audio.context.currentTime;
  const smoothing = Math.max(0.015, deltaTime * 0.9);

  audio.brakeGain.gain.setTargetAtTime(targetGain, now, smoothing);
  audio.brakeFilter.frequency.setTargetAtTime(targetFrequency, now, smoothing);
  audio.brakeSquealGain.gain.setTargetAtTime(squealGainTarget, now, smoothing * 0.9);
  audio.brakeSquealOscillator.frequency.setTargetAtTime(
    squealFrequencyTarget,
    now,
    smoothing * 0.75,
  );
}

function clamp(value, minValue, maxValue) {
  return Math.max(minValue, Math.min(maxValue, value));
}

function moveToward(value, target, maxDelta) {
  if (value < target) {
    return Math.min(value + maxDelta, target);
  }

  if (value > target) {
    return Math.max(value - maxDelta, target);
  }

  return value;
}

function formatScore(score) {
  return String(score).padStart(6, "0");
}

function formatLapTimer(seconds) {
  const clampedSeconds = Math.max(0, Math.floor(seconds));
  return String(clampedSeconds).padStart(2, "0");
}

function hasCrossedStartLine(previousRoadPosition, currentRoadPosition, wrappedTrack) {
  const trackSegmentCount = Math.floor(TRACK_LENGTH / SEGMENT_LENGTH);
  const normalizedStartSegmentIndex =
    ((START_LINE_SEGMENT_OFFSET % trackSegmentCount) + trackSegmentCount)
    % trackSegmentCount;
  const startLineRoadPosition = normalizedStartSegmentIndex * SEGMENT_LENGTH;

  if (!wrappedTrack) {
    return (
      previousRoadPosition < startLineRoadPosition
      && currentRoadPosition >= startLineRoadPosition
    );
  }

  return (
    previousRoadPosition < startLineRoadPosition
    || currentRoadPosition >= startLineRoadPosition
  );
}

function startGame() {
  unlockAudio();
  game.score = 0;
  game.roadPosition = 0;
  game.elapsedTime = 0;
  game.speed = game.baseSpeed;
  game.offroadTime = 0;
  game.backgroundShift = 0;
  game.pickupMessageText = "";
  game.pickupMessageTime = 0;
  game.steeringLockTime = 0;
  game.lapTimerSeconds = LAP_TIMER_START_SECONDS;
  resetPlayer(game.player);
  resetCollectibles(game.collectibles);
  game.state = GAME_STATES.playing;
  pauseBackgroundMusic(true);
  playBackgroundMusic();
}

function endGame() {
  game.speed = 0;
  game.state = GAME_STATES.gameover;
  updateBrakeSound(MAX_DELTA_TIME);
  pauseBackgroundMusic();
}

function togglePause() {
  if (game.state === GAME_STATES.playing) {
    game.state = GAME_STATES.paused;
    updateBrakeSound(MAX_DELTA_TIME);
    pauseBackgroundMusic();
    return;
  }

  if (game.state === GAME_STATES.paused) {
    game.state = GAME_STATES.playing;
    playBackgroundMusic();
  }
}

function update(deltaTime) {
  if (game.state !== GAME_STATES.playing) {
    updateBrakeSound(deltaTime);
    return;
  }

  game.elapsedTime += deltaTime;
  game.steeringLockTime = Math.max(0, game.steeringLockTime - deltaTime);

  if (game.steeringLockTime > 0) {
    game.speed = 0;
  } else {
    const speedRatio = clamp(
      (game.speed - PLAYER_MIN_SPEED) / (PLAYER_MAX_SPEED - PLAYER_MIN_SPEED),
      0,
      1,
    );

    if (input.up && !input.down) {
      const accelerationStrength = 1 - speedRatio * 0.42;
      game.speed += PLAYER_ACCELERATION * accelerationStrength * deltaTime;
    } else if (input.down && !input.up) {
      const brakeStrength = 0.78 + speedRatio * 0.58;
      game.speed -= PLAYER_BRAKE_DECELERATION * brakeStrength * deltaTime;
    } else {
      game.speed -= PLAYER_COAST_DECELERATION * deltaTime;
    }

    const maxAllowedSpeed = game.player.isOffroad
      ? PLAYER_MAX_SPEED * OFFROAD_SPEED_FACTOR
      : PLAYER_MAX_SPEED;
    game.speed = clamp(game.speed, PLAYER_MIN_SPEED, maxAllowedSpeed);
  }

  syncBackgroundMusicSpeed();

  const previousRoadPosition = game.roadPosition;
  const nextRoadPosition = previousRoadPosition + game.speed * deltaTime;
  const wrappedTrack = nextRoadPosition >= TRACK_LENGTH;

  game.roadPosition = nextRoadPosition % TRACK_LENGTH;
  if (hasCrossedStartLine(previousRoadPosition, game.roadPosition, wrappedTrack)) {
    game.lapTimerSeconds = LAP_TIMER_START_SECONDS;
  } else {
    game.lapTimerSeconds = Math.max(0, game.lapTimerSeconds - deltaTime);

    if (game.lapTimerSeconds <= 0) {
      game.speed = 0;
      game.state = GAME_STATES.menu;
      pauseBackgroundMusic();
      return;
    }
  }

  const rockHit = collideWithRocks(
    game.collectibles,
    game.player,
    game.roadPosition,
  );

  if (rockHit.hitCount > 0) {
    unlockAudio();
    playRockImpactSound(rockHit.hitCount, rockHit.direction);
    game.speed = 0;
    game.player.speedX = ROCK_THROW_LATERAL_SPEED * rockHit.direction;
    game.player.steering = 0;
    game.steeringLockTime = Math.max(
      game.steeringLockTime,
      ROCK_STEERING_LOCK_DURATION,
    );
  }

  const roadCurve = getRoadCurveAt(game.roadPosition);
  const lookaheadCurve = getRoadCurveAt(
    game.roadPosition + CURVE_LOOKAHEAD_DISTANCE,
  );
  const blendedRoadCurve =
    roadCurve + (lookaheadCurve - roadCurve) * CURVE_LOOKAHEAD_BLEND;
  game.backgroundShift +=
    roadCurve * game.speed * deltaTime * BACKGROUND_CURVE_SHIFT_FACTOR;

  const steeringInput = game.steeringLockTime > 0
    ? {
      ...input,
      left: false,
      right: false,
    }
    : input;

  updatePlayer(
    game.player,
    steeringInput,
    deltaTime,
    blendedRoadCurve,
    game.speed,
    game.baseSpeed,
  );

  if (Math.abs(game.player.x) > GAMEOVER_OFFROAD_LIMIT) {
    game.offroadTime += deltaTime;
  } else {
    game.offroadTime = 0;
  }

  if (game.offroadTime >= GAMEOVER_OFFROAD_DURATION) {
    endGame();
    return;
  }

  const collectedPoints = collectFlags(
    game.collectibles,
    game.player,
    game.roadPosition,
  );

  updateCollectibleAnimations(game.collectibles, deltaTime, game.roadPosition);

  if (collectedPoints > 0) {
    unlockAudio();
    playFlagPickupSound(collectedPoints);
    game.score += collectedPoints;
    game.pickupMessageText = `+${collectedPoints}`;
    game.pickupMessageTime = PICKUP_MESSAGE_DURATION;
  }

  if (game.pickupMessageTime > 0) {
    game.pickupMessageTime = Math.max(0, game.pickupMessageTime - deltaTime);
  }

  updateBrakeSound(deltaTime);
}

function syncUi() {
  scoreElement.textContent = formatScore(game.score);
  lapTimerElement.textContent = formatLapTimer(game.lapTimerSeconds);
  messageElement.hidden = game.state === GAME_STATES.playing;
  messageElement.textContent = UI_MESSAGE_TEXT[game.state] ?? "";
  const isPickupMessageVisible =
    game.state === GAME_STATES.playing && game.pickupMessageTime > 0;
  pickupMessageElement.hidden = !isPickupMessageVisible;
  pickupMessageElement.textContent = game.pickupMessageText;

  if (!isPickupMessageVisible) {
    pickupMessageElement.style.opacity = "";
    pickupMessageElement.style.transform = "";
    return;
  }

  const pickupProgress = 1 - game.pickupMessageTime / PICKUP_MESSAGE_DURATION;
  const pickupRisePixels = viewportState.height * PICKUP_MESSAGE_RISE_SCALE;
  const pickupOffsetY = -pickupProgress * pickupRisePixels;
  pickupMessageElement.style.opacity = String(1 - pickupProgress);
  pickupMessageElement.style.transform = `translateY(${pickupOffsetY}px)`;
}

function render() {
  renderScene(context, canvas, game, viewportState);
  syncUi();
}

function loop(currentTime) {
  const rawDeltaTime = (currentTime - lastFrameTime) / 1000;
  const deltaTime = Math.min(rawDeltaTime || 0, MAX_DELTA_TIME);

  lastFrameTime = currentTime;
  update(deltaTime);
  render();

  requestAnimationFrame(loop);
}

document.addEventListener("keydown", (event) => {
  unlockAudio();

  if (event.key === "Escape") {
    togglePause();
    return;
  }

  if (
    event.key === "Enter" &&
    (game.state === GAME_STATES.menu || game.state === GAME_STATES.gameover)
  ) {
    startGame();
  }
});

// Initialize viewport and listen for resize events.
setupViewport();
applyViewportLayout();

window.addEventListener("resize", () => {
  setupViewport();
  applyViewportLayout();
});

render();
requestAnimationFrame(loop);
