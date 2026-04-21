import { DRAW_DISTANCE, getVisibleSegments } from "./road.js";

const COLORS = {
  skyTop: "#b9eaff",
  skyBottom: "#dcf7ff",
  grassLight: "#43a65d",
  grassDark: "#398f50",
  mountainFar: "#c8ced4",
  mountainNear: "#8f98a2",
  roadLight: "#666b78",
  roadDark: "#565b66",
  rumbleLight: "#fff4d8",
  rumbleDark: "#e34b5f",
  lane: "#f7df58",
  car: "#ff426d",
  windshield: "#ffffff",
};

const LANE_STRIPE_PERIOD = 6;
const LANE_STRIPE_LENGTH = 3;

function drawPolygon(context, points, color) {
  context.fillStyle = color;
  context.beginPath();
  context.moveTo(points[0].x, points[0].y);

  for (let index = 1; index < points.length; index += 1) {
    context.lineTo(points[index].x, points[index].y);
  }

  context.closePath();
  context.fill();
}

function drawEquilateralMountain(context, centerX, baseY, sideLength, color) {
  const halfSide = sideLength * 0.5;
  const height = (sideLength * Math.sqrt(3)) / 2;

  drawPolygon(
    context,
    [
      { x: centerX - halfSide, y: baseY },
      { x: centerX, y: baseY - height },
      { x: centerX + halfSide, y: baseY },
    ],
    color,
  );
}

function drawMountainLayer(context, offset, horizon, width, sideLength, color) {
  const spacing = sideLength * 0.88;
  const startX = offset - sideLength;
  const count = Math.ceil(width / spacing) + 5;

  for (let index = 0; index < count; index += 1) {
    drawEquilateralMountain(
      context,
      startX + index * spacing,
      horizon,
      sideLength,
      color,
    );
  }
}

function drawBackground(context, canvas, roadPosition) {
  const { width, height } = canvas;
  const horizon = height * 0.44;
  const farParallax = -(roadPosition * 0.018) % width;
  const nearParallax = -(roadPosition * 0.032) % width;
  const sky = context.createLinearGradient(0, 0, 0, horizon);

  sky.addColorStop(0, COLORS.skyTop);
  sky.addColorStop(1, COLORS.skyBottom);
  context.fillStyle = sky;
  context.fillRect(0, 0, width, horizon);

  context.fillStyle = "#ffd64d";
  context.beginPath();
  context.arc(width * 0.82, height * 0.19, height * 0.075, 0, Math.PI * 2);
  context.fill();

  for (let repeat = -1; repeat <= 1; repeat += 1) {
    drawMountainLayer(
      context,
      farParallax + repeat * width + width * 0.04,
      horizon,
      width,
      width * 0.09,
      COLORS.mountainFar,
    );
    drawMountainLayer(
      context,
      nearParallax + repeat * width - width * 0.02,
      horizon,
      width,
      width * 0.13,
      COLORS.mountainNear,
    );
  }

  context.fillStyle = COLORS.grassLight;
  context.fillRect(0, horizon, width, height - horizon);
}

function projectRoad(visibleSegments, canvas) {
  const { width, height } = canvas;
  const horizon = height * 0.44;
  const roadArea = height * 0.64;
  const screenBottom = height + 80;
  const projected = [];
  let lateralOffset = 0;
  let curveSpeed = 0;

  for (const item of visibleSegments) {
    const perspective = 1 / (1 + item.depth * 0.105);
    const roadHalfWidth = width * 0.52 * perspective;
    const rumbleWidth = width * 0.075 * perspective;
    const laneWidth = width * 0.012 * perspective;
    const projectedY =
      horizon + roadArea * perspective - item.segment.elevation * perspective;
    const y = item.step === 0 ? Math.max(projectedY, screenBottom) : projectedY;
    const centerX = width * 0.5 + lateralOffset * perspective;

    projected.push({
      color: item.segment.color,
      lanePhase:
        (item.worldIndex - item.segmentPercent + LANE_STRIPE_PERIOD) %
        LANE_STRIPE_PERIOD,
      centerX,
      y,
      laneWidth,
      leftRoad: centerX - roadHalfWidth,
      rightRoad: centerX + roadHalfWidth,
      leftRumble: centerX - roadHalfWidth - rumbleWidth,
      rightRumble: centerX + roadHalfWidth + rumbleWidth,
    });

    lateralOffset += curveSpeed;
    curveSpeed += item.segment.curve * 0.45;
  }

  return projected;
}

function drawRoad(context, canvas, roadPosition) {
  const visibleSegments = getVisibleSegments(roadPosition);
  const projected = projectRoad(visibleSegments, canvas);

  for (let index = projected.length - 1; index > 0; index -= 1) {
    const far = projected[index];
    const near = projected[index - 1];
    const isLight = near.color === 0;

    context.fillStyle = isLight ? COLORS.grassLight : COLORS.grassDark;
    context.fillRect(
      0,
      far.y,
      canvas.width,
      Math.max(1, near.y - far.y + 1),
    );

    drawPolygon(
      context,
      [
        { x: far.leftRumble, y: far.y },
        { x: far.rightRumble, y: far.y },
        { x: near.rightRumble, y: near.y },
        { x: near.leftRumble, y: near.y },
      ],
      isLight ? COLORS.rumbleLight : COLORS.rumbleDark,
    );

    drawPolygon(
      context,
      [
        { x: far.leftRoad, y: far.y },
        { x: far.rightRoad, y: far.y },
        { x: near.rightRoad, y: near.y },
        { x: near.leftRoad, y: near.y },
      ],
      isLight ? COLORS.roadLight : COLORS.roadDark,
    );

    if (near.lanePhase < LANE_STRIPE_LENGTH) {
      drawPolygon(
        context,
        [
          { x: far.centerX - far.laneWidth, y: far.y },
          { x: far.centerX + far.laneWidth, y: far.y },
          { x: near.centerX + near.laneWidth, y: near.y },
          { x: near.centerX - near.laneWidth, y: near.y },
        ],
        COLORS.lane,
      );
    }
  }
}

function drawPlayer(context, canvas, player, elapsedTime) {
  const { width, height } = canvas;
  const roadCenterX = width * 0.5;
  const roadHalfWidth = width * 0.36;
  const carWidth = player.width;
  const carHeight = player.height;
  const carX = roadCenterX + player.x * roadHalfWidth - carWidth * 0.5;
  const carY = height * 0.78;
  const lean = player.steering * 9;
  const shake = player.isOffroad ? Math.sin(elapsedTime * 55) * 2 : 0;
  const bodyColor = player.isOffroad ? "#d92f5b" : COLORS.car;

  drawPolygon(
    context,
    [
      { x: carX + 12 + lean + shake, y: carY + carHeight },
      { x: carX + carWidth - 12 + lean + shake, y: carY + carHeight },
      { x: carX + carWidth - 21 - lean + shake, y: carY + 10 },
      { x: carX + 21 - lean + shake, y: carY + 10 },
    ],
    bodyColor,
  );

  drawPolygon(
    context,
    [
      { x: carX + 31 - lean * 0.4 + shake, y: carY + 8 },
      { x: carX + carWidth - 31 - lean * 0.4 + shake, y: carY + 8 },
      { x: carX + carWidth - 23 + lean * 0.3 + shake, y: carY + 27 },
      { x: carX + 23 + lean * 0.3 + shake, y: carY + 27 },
    ],
    COLORS.windshield,
  );

  context.fillStyle = "#20242f";
  context.fillRect(carX + 10 + lean + shake, carY + carHeight - 8, 18, 8);
  context.fillRect(
    carX + carWidth - 28 + lean + shake,
    carY + carHeight - 8,
    18,
    8,
  );
}

export function renderScene(context, canvas, game) {
  context.clearRect(0, 0, canvas.width, canvas.height);
  drawBackground(context, canvas, game.roadPosition);
  drawRoad(context, canvas, game.roadPosition);
  drawPlayer(context, canvas, game.player, game.elapsedTime);
}
