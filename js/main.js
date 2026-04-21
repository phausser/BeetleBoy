import { createInput } from "./input.js";
import { createPlayer, resetPlayer, updatePlayer } from "./player.js";
import { TRACK_LENGTH } from "./road.js";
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
  player: createPlayer(),
};

const MAX_DELTA_TIME = 0.05;
const ROAD_SCROLL_SPEED = 620;

let lastFrameTime = 0;

function formatScore(score) {
  return String(score).padStart(6, "0");
}

function startGame() {
  game.score = 0;
  game.roadPosition = 0;
  game.elapsedTime = 0;
  resetPlayer(game.player);
  game.state = "playing";
}

function update(deltaTime) {
  if (game.state !== "playing") {
    return;
  }

  game.elapsedTime += deltaTime;
  game.roadPosition =
    (game.roadPosition + ROAD_SCROLL_SPEED * deltaTime) % TRACK_LENGTH;
  updatePlayer(game.player, input, deltaTime);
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
