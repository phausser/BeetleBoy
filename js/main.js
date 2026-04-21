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
};

function formatScore(score) {
  return String(score).padStart(6, "0");
}

function drawPlaceholderScene() {
  const { width, height } = canvas;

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
  context.fillRect(width * 0.495, height * 0.68, width * 0.01, height * 0.08);
  context.fillRect(width * 0.495, height * 0.82, width * 0.01, height * 0.12);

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

render();
