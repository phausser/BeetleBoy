const canvas = document.querySelector("#game-canvas");
const scoreElement = document.querySelector("#score");
const messageElement = document.querySelector("#game-message");
const context = canvas?.getContext("2d");

if (!canvas || !context || !scoreElement || !messageElement) {
  throw new Error("Flag Rush Racer could not find its required DOM elements.");
}

const game = {
  score: 0,
  state: "menu",
  roadOffset: 0,
  elapsedTime: 0,
};

const MAX_DELTA_TIME = 0.05;
const ROAD_SCROLL_SPEED = 280;

let lastFrameTime = 0;

function formatScore(score) {
  return String(score).padStart(6, "0");
}

function startGame() {
  game.score = 0;
  game.roadOffset = 0;
  game.elapsedTime = 0;
  game.state = "playing";
}

function update(deltaTime) {
  if (game.state !== "playing") {
    return;
  }

  game.elapsedTime += deltaTime;
  game.roadOffset = (game.roadOffset + ROAD_SCROLL_SPEED * deltaTime) % 160;
}

function drawPlaceholderScene() {
  const { width, height } = canvas;
  const markerWidth = width * 0.01;
  const markerHeight = height * 0.08;
  const markerGap = height * 0.06;

  const sky = context.createLinearGradient(0, 0, 0, height * 0.58);
  sky.addColorStop(0, "#55b9ff");
  sky.addColorStop(1, "#ffe27a");
  context.fillStyle = sky;
  context.fillRect(0, 0, width, height);

  context.fillStyle = "#3e8f4f";
  context.fillRect(0, height * 0.58, width, height * 0.42);

  context.fillStyle = "#5b5f74";
  context.beginPath();
  context.moveTo(width * 0.44, height * 0.58);
  context.lineTo(width * 0.56, height * 0.58);
  context.lineTo(width * 0.82, height);
  context.lineTo(width * 0.18, height);
  context.closePath();
  context.fill();

  context.fillStyle = "#f5d547";
  for (
    let markerY = height * 0.62 + game.roadOffset;
    markerY < height + markerHeight;
    markerY += markerHeight + markerGap
  ) {
    const progress = (markerY - height * 0.58) / (height * 0.42);
    const scaledWidth = markerWidth * (0.5 + progress);
    const scaledHeight = markerHeight * (0.6 + progress);

    context.fillRect(
      width * 0.5 - scaledWidth * 0.5,
      markerY,
      scaledWidth,
      scaledHeight,
    );
  }

  context.fillStyle = "#ff426d";
  context.fillRect(width * 0.455, height * 0.76, width * 0.09, height * 0.1);

  context.fillStyle = "#ffffff";
  context.fillRect(width * 0.47, height * 0.735, width * 0.06, height * 0.04);
}

function syncUi() {
  scoreElement.textContent = formatScore(game.score);
  messageElement.hidden = game.state === "playing";
}

function render() {
  drawPlaceholderScene();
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
