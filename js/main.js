import { createInput } from "./input.js";
import {
  collectFlags,
  createCollectibles,
  resetCollectibles,
} from "./collectibles.js";
import { createPlayer, resetPlayer, updatePlayer } from "./player.js";
import { TRACK_LENGTH, getRoadCurveAt } from "./road.js";
import { renderScene } from "./renderer.js";

const canvas = document.querySelector("#game-canvas");
const scoreElement = document.querySelector("#score");
const messageElement = document.querySelector("#game-message");
const context = canvas?.getContext("2d");
const input = createInput();

if (!canvas || !context || !scoreElement || !messageElement) {
  throw new Error("Flag Rush Racer could not find its required DOM elements.");
}

const game = {
  score: 0,
  state: "menu",
  roadPosition: 0,
  elapsedTime: 0,
  baseSpeed: 5000,
  speed: 5000,
  player: createPlayer(),
  collectibles: createCollectibles(),
};

const MAX_DELTA_TIME = 0.05;

let lastFrameTime = 0;

function formatScore(score) {
  return String(score).padStart(6, "0");
}

function startGame() {
  game.score = 0;
  game.roadPosition = 0;
  game.elapsedTime = 0;
  game.speed = game.baseSpeed;
  resetPlayer(game.player);
  resetCollectibles(game.collectibles);
  game.state = "playing";
}

function update(deltaTime) {
  if (game.state !== "playing") {
    return;
  }

  game.elapsedTime += deltaTime;
  game.speed = game.player.isOffroad ? game.baseSpeed * 0.82 : game.baseSpeed;
  game.roadPosition =
    (game.roadPosition + game.speed * deltaTime) % TRACK_LENGTH;
  updatePlayer(
    game.player,
    input,
    deltaTime,
    getRoadCurveAt(game.roadPosition),
  );
  game.score += collectFlags(game.collectibles, game.player, game.roadPosition);
}

function syncUi() {
  scoreElement.textContent = formatScore(game.score);
  messageElement.hidden = game.state === "playing";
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
  if (event.key === "Enter" && game.state === "menu") {
    startGame();
  }
});

render();
requestAnimationFrame(loop);
