import { getVisibleSegments } from "./road.js";

const COLORS = {
  skyTop: "#b9eaff",
  skyBottom: "#dcf7ff",
  grassLight: "#43a65d",
  grassDark: "#398f50",
  mountainFar: "#999999",
  mountainNear: "#666666",
  roadLight: "#6c6c6c",
  roadDark: "#666666",
  rumbleLight: "#fff4d8",
  rumbleDark: "#e34b5f",
  lane: "#ffffff",
  car: "#ff426d",
  windshield: "#ffffff",
};

const BACKGROUND_DIRECTION_LOOKAHEAD = 28;
const MOUNTAIN_FAR_PARALLAX = 0.0014;
const MOUNTAIN_NEAR_PARALLAX = 0.0048;
const MOUNTAIN_FAR_SIDE_RATIOS = [0.072, 0.058, 0.083, 0.064, 0.091, 0.061];
const MOUNTAIN_NEAR_SIDE_RATIOS = [0.126, 0.108, 0.145, 0.119, 0.156];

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

function drawMountainLayer(
  context,
  offset,
  baseY,
  width,
  sideRatios,
  color,
) {
  const sideLengths = sideRatios.map((sideRatio) => sideRatio * width);
  const tileWidth = sideLengths.reduce((sum, sideLength) => sum + sideLength, 0);
  const wrappedOffset = ((offset % tileWidth) + tileWidth) % tileWidth;
  let mountainX = -wrappedOffset - tileWidth;

  while (mountainX < width + tileWidth) {
    for (const sideLength of sideLengths) {
      drawEquilateralMountain(
        context,
        mountainX + sideLength * 0.5,
        baseY,
        sideLength,
        color,
      );
      mountainX += sideLength;
    }
  }
}

function interpolateEdgeX(farX, nearX, farY, nearY, targetY) {
  const height = nearY - farY;

  if (Math.abs(height) < 0.001) {
    return farX;
  }

  return farX + (nearX - farX) * ((targetY - farY) / height);
}

function getRoadDirection(visibleSegments) {
  let totalCurve = 0;
  let totalWeight = 0;

  for (const item of visibleSegments) {
    if (item.step > BACKGROUND_DIRECTION_LOOKAHEAD) {
      break;
    }

    const progress = item.step / BACKGROUND_DIRECTION_LOOKAHEAD;
    const weight = (1 - progress) ** 4;

    totalCurve += item.segment.curve * weight;
    totalWeight += weight;
  }

  return totalWeight > 0 ? totalCurve / totalWeight : 0;
}

function drawBackground(context, canvas, visibleSegments, roadPosition) {
  const { width, height } = canvas;
  const horizon = height * 0.44;
  const roadDirection = getRoadDirection(visibleSegments);
  const curveStrength = Math.min(Math.abs(roadDirection), 1);
  const parallaxSpeedScale = 0.08 + curveStrength * 0.65;
  const farParallax = -roadPosition * MOUNTAIN_FAR_PARALLAX * parallaxSpeedScale;
  const nearParallax =
    -roadPosition * MOUNTAIN_NEAR_PARALLAX * parallaxSpeedScale;
  const farDirectionOffset = -roadDirection * width * 0.035;
  const nearDirectionOffset = -roadDirection * width * 0.09;
  const farBaseY = horizon - height * 0.02;
  const nearBaseY = horizon + height * 0.06;
  const sky = context.createLinearGradient(0, 0, 0, horizon);

  sky.addColorStop(0, COLORS.skyTop);
  sky.addColorStop(1, COLORS.skyBottom);
  context.fillStyle = sky;
  context.fillRect(0, 0, width, horizon);

  context.fillStyle = "#ffd64d";
  context.beginPath();
  context.arc(width * 0.82, height * 0.19, height * 0.075, 0, Math.PI * 2);
  context.fill();

  drawMountainLayer(
    context,
    farParallax + farDirectionOffset,
    farBaseY,
    width,
    MOUNTAIN_FAR_SIDE_RATIOS,
    COLORS.mountainFar,
  );
  drawMountainLayer(
    context,
    nearParallax + nearDirectionOffset,
    nearBaseY,
    width,
    MOUNTAIN_NEAR_SIDE_RATIOS,
    COLORS.mountainNear,
  );

  context.fillStyle = COLORS.grassLight;
  context.fillRect(0, horizon, width, height - horizon);
}

function projectRoad(visibleSegments, canvas) {
  const { width, height } = canvas;
  const horizon = height * 0.44;
  const roadArea = height * 0.84;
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

function drawRoad(context, canvas, visibleSegments) {
  const projected = projectRoad(visibleSegments, canvas);
  const spans = [];

  for (let index = projected.length - 1; index > 0; index -= 1) {
    const far = projected[index];
    const near = projected[index - 1];
    const isLight = near.color === 0;
    const farY = far.y - 1.2;
    const nearY = near.y + 1.2;
    const farLeftRumble = interpolateEdgeX(
      far.leftRumble,
      near.leftRumble,
      far.y,
      near.y,
      farY,
    );
    const farRightRumble = interpolateEdgeX(
      far.rightRumble,
      near.rightRumble,
      far.y,
      near.y,
      farY,
    );
    const nearLeftRumble = interpolateEdgeX(
      far.leftRumble,
      near.leftRumble,
      far.y,
      near.y,
      nearY,
    );
    const nearRightRumble = interpolateEdgeX(
      far.rightRumble,
      near.rightRumble,
      far.y,
      near.y,
      nearY,
    );
    const farLeftRoad = interpolateEdgeX(
      far.leftRoad,
      near.leftRoad,
      far.y,
      near.y,
      farY,
    );
    const farRightRoad = interpolateEdgeX(
      far.rightRoad,
      near.rightRoad,
      far.y,
      near.y,
      farY,
    );
    const nearLeftRoad = interpolateEdgeX(
      far.leftRoad,
      near.leftRoad,
      far.y,
      near.y,
      nearY,
    );
    const nearRightRoad = interpolateEdgeX(
      far.rightRoad,
      near.rightRoad,
      far.y,
      near.y,
      nearY,
    );
    const span = {
      farY,
      nearY,
      grassColor: !isLight ? COLORS.grassLight : COLORS.grassDark,
      rumbleColor: !isLight ? COLORS.rumbleLight : COLORS.rumbleDark,
      roadColor: !isLight ? COLORS.roadLight : COLORS.roadDark,
      rumblePoints: [
        { x: farLeftRumble, y: farY },
        { x: farRightRumble, y: farY },
        { x: nearRightRumble, y: nearY },
        { x: nearLeftRumble, y: nearY },
      ],
      roadPoints: [
        { x: farLeftRoad, y: farY },
        { x: farRightRoad, y: farY },
        { x: nearRightRoad, y: nearY },
        { x: nearLeftRoad, y: nearY },
      ],
      lanePoints: null,
    };

    if (!isLight) {
      const farLeftLane = interpolateEdgeX(
        far.centerX - far.laneWidth,
        near.centerX - near.laneWidth,
        far.y,
        near.y,
        far.y,
      );
      const farRightLane = interpolateEdgeX(
        far.centerX + far.laneWidth,
        near.centerX + near.laneWidth,
        far.y,
        near.y,
        far.y,
      );
      const nearLeftLane = interpolateEdgeX(
        far.centerX - far.laneWidth,
        near.centerX - near.laneWidth,
        far.y,
        near.y,
        near.y,
      );
      const nearRightLane = interpolateEdgeX(
        far.centerX + far.laneWidth,
        near.centerX + near.laneWidth,
        far.y,
        near.y,
        near.y,
      );

      span.lanePoints = [
        { x: farLeftLane, y: far.y },
        { x: farRightLane, y: far.y },
        { x: nearRightLane, y: near.y },
        { x: nearLeftLane, y: near.y },
      ];
    }

    spans.push(span);
  }

  for (const span of spans) {
    context.fillStyle = span.grassColor;
    context.fillRect(
      0,
      span.farY,
      canvas.width,
      Math.max(1, span.nearY - span.farY),
    );
  }

  for (const span of spans) {
    drawPolygon(context, span.rumblePoints, span.rumbleColor);
  }

  for (const span of spans) {
    drawPolygon(context, span.roadPoints, span.roadColor);
  }

  for (const span of spans) {
    if (span.lanePoints) {
      drawPolygon(context, span.lanePoints, COLORS.lane);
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
  const lean = -player.steering * 9;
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
  const visibleSegments = getVisibleSegments(game.roadPosition);

  context.clearRect(0, 0, canvas.width, canvas.height);
  drawBackground(context, canvas, visibleSegments, game.roadPosition);
  drawRoad(context, canvas, visibleSegments);
  drawPlayer(context, canvas, game.player, game.elapsedTime);
}
