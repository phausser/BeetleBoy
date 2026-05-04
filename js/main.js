import { createInput } from "./input.js";
import {
  collectFlags,
  createCollectibles,
  resetCollectibles,
} from "./collectibles.js";
import { createPlayer, resetPlayer, updatePlayer } from "./player.js";
import { SEGMENT_LENGTH, TRACK_LENGTH, getRoadCurveAt } from "./road.js";
import { renderScene } from "./renderer.js";

const canvas = document.querySelector("#game-canvas");
const scoreElement = document.querySelector("#score");
const lapTimerElement = document.querySelector("#lap-timer");
const messageElement = document.querySelector("#game-message");
const pickupMessageElement = document.querySelector("#pickup-message");
const context = canvas?.getContext("2d");
const input = createInput();
const backgroundMusic = new Audio("assets/audio/sunbuggy-sprint.mp3");

if (!canvas || !context || !scoreElement || !lapTimerElement || !messageElement || !pickupMessageElement) {
  throw new Error("Flag Rush Racer could not find its required DOM elements.");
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
const PICKUP_MESSAGE_RISE_PIXELS = 22;
const BACKGROUND_CURVE_SHIFT_FACTOR = 0.82;
const MUSIC_MIN_PLAYBACK_RATE = 0.78;
const MUSIC_MAX_PLAYBACK_RATE = 1.32;
const PLAYER_MIN_SPEED = 2800;
const PLAYER_BASE_SPEED = 5000;
const PLAYER_MAX_SPEED = 8200;
const PLAYER_ACCELERATION = 4200;
const PLAYER_BRAKE_DECELERATION = 6400;
const PLAYER_COAST_RECENTER = 1800;
const OFFROAD_SPEED_FACTOR = 0.82;
const LAP_TIMER_START_SECONDS = 30;
const START_LINE_SEGMENT_OFFSET = 16;
const UI_MESSAGE_TEXT = {
  menu: "Press Enter to Start",
  paused: "Paused - Press Escape to Resume",
  gameover: "Game Over - Press Enter to Restart",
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
  game.score = 0;
  game.roadPosition = 0;
  game.elapsedTime = 0;
  game.speed = game.baseSpeed;
  game.offroadTime = 0;
  game.backgroundShift = 0;
  game.pickupMessageText = "";
  game.pickupMessageTime = 0;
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
  pauseBackgroundMusic();
}

function togglePause() {
  if (game.state === GAME_STATES.playing) {
    game.state = GAME_STATES.paused;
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
    return;
  }

  game.elapsedTime += deltaTime;

  if (input.up && !input.down) {
    game.speed += PLAYER_ACCELERATION * deltaTime;
  } else if (input.down && !input.up) {
    game.speed -= PLAYER_BRAKE_DECELERATION * deltaTime;
  } else {
    game.speed = moveToward(
      game.speed,
      game.baseSpeed,
      PLAYER_COAST_RECENTER * deltaTime,
    );
  }

  const maxAllowedSpeed = game.player.isOffroad
    ? PLAYER_MAX_SPEED * OFFROAD_SPEED_FACTOR
    : PLAYER_MAX_SPEED;
  game.speed = clamp(game.speed, PLAYER_MIN_SPEED, maxAllowedSpeed);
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

  const roadCurve = getRoadCurveAt(game.roadPosition);
  game.backgroundShift +=
    roadCurve * game.speed * deltaTime * BACKGROUND_CURVE_SHIFT_FACTOR;
  updatePlayer(
    game.player,
    input,
    deltaTime,
    roadCurve,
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

  if (collectedPoints > 0) {
    game.score += collectedPoints;
    game.pickupMessageText = `+${collectedPoints}`;
    game.pickupMessageTime = PICKUP_MESSAGE_DURATION;
  }

  if (game.pickupMessageTime > 0) {
    game.pickupMessageTime = Math.max(0, game.pickupMessageTime - deltaTime);
  }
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
  const pickupOffsetY = -pickupProgress * PICKUP_MESSAGE_RISE_PIXELS;
  pickupMessageElement.style.opacity = String(1 - pickupProgress);
  pickupMessageElement.style.transform = `translateY(${pickupOffsetY}px)`;
}

function render() {
  renderScene(context, canvas, game);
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

render();
requestAnimationFrame(loop);
