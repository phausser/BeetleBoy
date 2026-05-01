import {
  SEGMENT_LENGTH,
  getRoadElevationAt,
  getVisibleSegments,
  normalizeRoadPosition,
} from "./road.js";

const COLORS = {
  skyTop: "#2090ff",
  skyBottom: "#7ad0ff",
  grassLight: "#54c270",
  grassDark: "#44b260",
  distanceBrown: "#ff8844",
  mountainFar: "#224499",
  mountainNear: "#113377",
  roadLight: "#7c7e80",
  roadDark: "#6c6e70",
  rumbleLight: "#f4f4f4",
  rumbleDark: "#ff315b",
  lane: "#c7cacf",
  treeLeafLight: "#5fc952",
  treeLeafDark: "#3b8f35",
  treeNeedleLight: "#47b648",
  treeNeedleDark: "#2f7f34",
  treeTrunk: "#6b4b2b",
  flagPole: "#f4f4f4",
  flagRed: "#ff315b",
  flagYellow: "#ffe15a",
  car: "#ff426d",
  windshield: "#ffffff",
};

const BACKGROUND_DIRECTION_LOOKAHEAD = 20;
const COLLECTIBLE_DRAW_DISTANCE = SEGMENT_LENGTH * 62;
const COLLECTIBLE_NEAR_CLIP_DISTANCE = SEGMENT_LENGTH;
const MOUNTAIN_FAR_PARALLAX = 0.0008;
const MOUNTAIN_NEAR_PARALLAX = 0.0028;
const MOUNTAIN_FAR_SIDE_RATIOS = [0.072, 0.058, 0.083, 0.064, 0.091, 0.061];
const MOUNTAIN_NEAR_SIDE_RATIOS = [0.104, 0.089, 0.119, 0.098, 0.129];
const BACKGROUND_HORIZON_RATIO = 0.50;
const GRASS_DISTANCE_SHADE_MIN = 0.15;
const ROAD_DISTANCE_SHADE_MIN = 0.20;
const PLAYER_BASE_Y_RATIO = 0.87;
const PLAYER_ROAD_HEIGHT_SCALE = 0.72;
const TREE_SEGMENT_INTERVAL = 25;
const TREE_LATERAL_OFFSET_FACTOR = 1.9;
const TREE_FADE_START_DISTANCE = SEGMENT_LENGTH * 100;
const TREE_FULL_VISIBLE_DISTANCE = SEGMENT_LENGTH * 50;
const TREE_LEAF_SOLID_GREEN = "#50df03";
const PLAYER_SPRITE = new Image();
let isPlayerSpriteLoaded = false;

PLAYER_SPRITE.src = "assets/images/buggy-rot.png";
PLAYER_SPRITE.addEventListener("load", () => {
  isPlayerSpriteLoaded = true;
});

function clamp(value, minValue, maxValue) {
  return Math.max(minValue, Math.min(maxValue, value));
}

function parseHexColor(hexColor) {
  const red = parseInt(hexColor.slice(1, 3), 16);
  const green = parseInt(hexColor.slice(3, 5), 16);
  const blue = parseInt(hexColor.slice(5, 7), 16);

  return { red, green, blue };
}

function mixColors(baseColor, targetColor, mixFactor) {
  const normalizedMix = clamp(mixFactor, 0, 1);

  return {
    red: Math.round(baseColor.red + (targetColor.red - baseColor.red) * normalizedMix),
    green: Math.round(baseColor.green + (targetColor.green - baseColor.green) * normalizedMix),
    blue: Math.round(baseColor.blue + (targetColor.blue - baseColor.blue) * normalizedMix),
  };
}

function shadeHexColor(hexColor, shadeFactor, tintHexColor = null, tintStrength = 0) {
  const normalizedShade = clamp(shadeFactor, 0, 1);
  const baseColor = parseHexColor(hexColor);
  const tintedColor = tintHexColor
    ? mixColors(
      baseColor,
      parseHexColor(tintHexColor),
      (1 - normalizedShade) * tintStrength,
    )
    : baseColor;
  const shadedRed = Math.round(tintedColor.red * normalizedShade);
  const shadedGreen = Math.round(tintedColor.green * normalizedShade);
  const shadedBlue = Math.round(tintedColor.blue * normalizedShade);

  return `rgb(${shadedRed}, ${shadedGreen}, ${shadedBlue})`;
}

function getDistanceShadeFactor(y, topY, bottomY, minShade) {
  if (bottomY - topY < 0.001) {
    return 1;
  }

  const progressToViewer = clamp((y - topY) / (bottomY - topY), 0, 1);
  return minShade + (1 - minShade) * progressToViewer;
}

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
  const halfSide = sideLength * 0.8;
  const height = (sideLength * Math.sqrt(3)) / 4;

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

function interpolateSpanEdge(far, near, edgeName, targetY) {
  return interpolateEdgeX(
    far[edgeName],
    near[edgeName],
    far.y,
    near.y,
    targetY,
  );
}

function createEdgeQuad(
  farLeftX,
  farRightX,
  nearRightX,
  nearLeftX,
  farY,
  nearY,
) {
  return [
    { x: farLeftX, y: farY },
    { x: farRightX, y: farY },
    { x: nearRightX, y: nearY },
    { x: nearLeftX, y: nearY },
  ];
}

function createRoadSurfacePoints(far, near, farY, nearY) {
  const farLeftRoadX = interpolateSpanEdge(far, near, "leftRoad", farY);
  const farRightRoadX = interpolateSpanEdge(far, near, "rightRoad", farY);
  const nearLeftRoadX = interpolateSpanEdge(far, near, "leftRoad", nearY);
  const nearRightRoadX = interpolateSpanEdge(far, near, "rightRoad", nearY);

  return createEdgeQuad(
    farLeftRoadX,
    farRightRoadX,
    nearRightRoadX,
    nearLeftRoadX,
    farY,
    nearY,
  );
}

function createRumbleStripPoints(far, near, farY, nearY) {
  const farLeftRumbleX = interpolateSpanEdge(far, near, "leftRumble", farY);
  const farRightRumbleX = interpolateSpanEdge(far, near, "rightRumble", farY);
  const nearLeftRumbleX = interpolateSpanEdge(far, near, "leftRumble", nearY);
  const nearRightRumbleX = interpolateSpanEdge(far, near, "rightRumble", nearY);

  return createEdgeQuad(
    farLeftRumbleX,
    farRightRumbleX,
    nearRightRumbleX,
    nearLeftRumbleX,
    farY,
    nearY,
  );
}

function createLaneStripePoints(far, near) {
  const farLeftLaneX = far.centerX - far.laneWidth;
  const farRightLaneX = far.centerX + far.laneWidth;
  const nearLeftLaneX = near.centerX - near.laneWidth;
  const nearRightLaneX = near.centerX + near.laneWidth;

  return createEdgeQuad(
    farLeftLaneX,
    farRightLaneX,
    nearRightLaneX,
    nearLeftLaneX,
    far.y,
    near.y,
  );
}

function createRoadSpan(far, near) {
  const isLightSegment = near.color === 0;
  const farY = far.y - 1.2;
  const nearY = near.y + 1.2;

  return {
    farY,
    nearY,
    grassColor: !isLightSegment ? COLORS.grassLight : COLORS.grassDark,
    rumbleColor: !isLightSegment ? COLORS.rumbleLight : COLORS.rumbleDark,
    roadColor: !isLightSegment ? COLORS.roadLight : COLORS.roadDark,
    laneColor: COLORS.lane,
    rumblePoints: createRumbleStripPoints(far, near, farY, nearY),
    roadPoints: createRoadSurfacePoints(far, near, farY, nearY),
    lanePoints: !isLightSegment ? createLaneStripePoints(far, near) : null,
  };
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

function drawBackground(context, canvas, visibleSegments, backgroundShift) {
  const { width, height } = canvas;
  const horizon = height * BACKGROUND_HORIZON_RATIO;
  const roadDirection = getRoadDirection(visibleSegments);
  const farParallax = -backgroundShift * MOUNTAIN_FAR_PARALLAX;
  const nearParallax = -backgroundShift * MOUNTAIN_NEAR_PARALLAX;
  const farDirectionOffset = roadDirection * width * 0.043;
  const nearDirectionOffset = roadDirection * width * 0.058;
  const mountainBaseY = horizon;
  const sky = context.createLinearGradient(0, 0, 0, horizon);

  sky.addColorStop(0, COLORS.skyTop);
  sky.addColorStop(1, COLORS.skyBottom);
  context.fillStyle = sky;
  context.fillRect(0, 0, width, horizon);

  drawMountainLayer(
    context,
    farParallax + farDirectionOffset,
    mountainBaseY,
    width,
    MOUNTAIN_FAR_SIDE_RATIOS,
    COLORS.mountainFar,
  );
  drawMountainLayer(
    context,
    nearParallax + nearDirectionOffset,
    mountainBaseY,
    width,
    MOUNTAIN_NEAR_SIDE_RATIOS,
    COLORS.mountainNear,
  );

  const horizonGrassColor = shadeHexColor(
    COLORS.grassDark,
    GRASS_DISTANCE_SHADE_MIN,
    COLORS.distanceBrown,
    0.24,
  );
  context.fillStyle = horizonGrassColor;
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
    const laneWidth = width * 0.024 * perspective;
    const projectedY =
      horizon + roadArea * perspective - item.segment.elevation * perspective;
    const y = item.step === 0 ? Math.max(projectedY, screenBottom) : projectedY;
    const centerX = width * 0.5 + lateralOffset * perspective;

    projected.push({
      color: item.segment.color,
      step: item.step,
      worldIndex: item.worldIndex,
      centerX,
      y,
      roadHalfWidth,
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

function drawRoad(context, canvas, projected) {
  const spans = [];
  let topSpanY = Number.POSITIVE_INFINITY;
  let bottomSpanY = Number.NEGATIVE_INFINITY;

  for (let index = projected.length - 1; index > 0; index -= 1) {
    const span = createRoadSpan(projected[index], projected[index - 1]);
    topSpanY = Math.min(topSpanY, span.farY);
    bottomSpanY = Math.max(bottomSpanY, span.nearY);
    spans.push(span);
  }

  for (const span of spans) {
    const centerY = (span.farY + span.nearY) * 0.5;
    const distanceShadeFactor = getDistanceShadeFactor(
      centerY,
      topSpanY,
      bottomSpanY,
      ROAD_DISTANCE_SHADE_MIN,
    );

    const grassShadeFactor = getDistanceShadeFactor(
      centerY,
      topSpanY,
      bottomSpanY,
      GRASS_DISTANCE_SHADE_MIN,
    );

    span.shadedGrassColor = shadeHexColor(
      span.grassColor,
      grassShadeFactor,
      COLORS.distanceBrown,
      0.18,
    );
    span.shadedRumbleColor = shadeHexColor(
      span.rumbleColor,
      distanceShadeFactor,
      COLORS.distanceBrown,
      0.22,
    );
    span.shadedRoadColor = shadeHexColor(
      span.roadColor,
      distanceShadeFactor,
      COLORS.distanceBrown,
      0.42,
    );
    span.shadedLaneColor = shadeHexColor(
      span.laneColor,
      distanceShadeFactor,
      COLORS.distanceBrown,
      0.58,
    );
  }

  for (const span of spans) {
    context.fillStyle = span.shadedGrassColor;
    context.fillRect(
      0,
      span.farY,
      canvas.width,
      Math.max(1, span.nearY - span.farY),
    );
  }

  for (const span of spans) {
    drawPolygon(context, span.rumblePoints, span.shadedRumbleColor);
  }

  for (const span of spans) {
    drawPolygon(context, span.roadPoints, span.shadedRoadColor);
  }

  for (const span of spans) {
    if (span.lanePoints) {
      drawPolygon(context, span.lanePoints, span.shadedLaneColor);
    }
  }
}

function drawDeciduousTree(context, tree, leafColorLight, leafColorDark) {
  const baseRadius = 8 + 56 * tree.scale;
  const leftRadius = baseRadius * 1.06;
  const rightRadius = baseRadius * 0.84;
  const topRadius = baseRadius * 1.24;
  const canopyBaseY = tree.y - baseRadius * 0.96;

  context.fillStyle = leafColorDark;
  context.beginPath();
  context.arc(
    tree.x - baseRadius * 0.08,
    canopyBaseY - baseRadius * 0.56,
    topRadius,
    0,
    Math.PI * 2,
  );
  context.fill();

  context.fillStyle = leafColorLight;
  context.beginPath();
  context.arc(
    tree.x - baseRadius * 0.78,
    canopyBaseY + baseRadius * 0.2,
    leftRadius,
    0,
    Math.PI * 2,
  );
  context.fill();

  context.beginPath();
  context.arc(
    tree.x + baseRadius * 0.72,
    canopyBaseY + baseRadius * 0.34,
    rightRadius,
    0,
    Math.PI * 2,
  );
  context.fill();
}
function getVisibleRoadsideTrees(projected, playerWidth, canvasWidth) {
  const trees = [];

  for (let index = projected.length - 1; index > 0; index -= 1) {
    const near = projected[index - 1];
    const far = projected[index];

    if (near.worldIndex % TREE_SEGMENT_INTERVAL !== 0) {
      continue;
    }

    const scale = near.roadHalfWidth / (canvasWidth * 0.52);
    const lateralOffset = playerWidth * scale * TREE_LATERAL_OFFSET_FACTOR;
    const treeDistance = near.step * SEGMENT_LENGTH;
    const opacity = clamp(
      (TREE_FADE_START_DISTANCE - treeDistance) /
        (TREE_FADE_START_DISTANCE - TREE_FULL_VISIBLE_DISTANCE),
      0,
      1,
    );

    trees.push({
      x: near.rightRumble + lateralOffset,
      y: near.y,
      scale,
      opacity,
    });
    trees.push({
      x: near.leftRumble - lateralOffset,
      y: near.y,
      scale,
      opacity,
    });
  }

  trees.sort((a, b) => a.y - b.y);
  return trees;
}

function drawRoadsideTrees(context, canvas, projected, playerWidth) {
  const horizonY = canvas.height * BACKGROUND_HORIZON_RATIO;
  const trees = getVisibleRoadsideTrees(projected, playerWidth, canvas.width);

  for (const tree of trees) {
    const shadeFactor = getDistanceShadeFactor(
      tree.y,
      horizonY,
      canvas.height,
      ROAD_DISTANCE_SHADE_MIN,
    );
    const leafColor = shadeHexColor(TREE_LEAF_SOLID_GREEN, shadeFactor);

    context.save();
    context.globalAlpha = tree.opacity;
    drawDeciduousTree(context, tree, leafColor, leafColor);
    context.restore();
  }
}

function interpolateProjectedRoad(near, far, progress) {
  const roadHalfWidthNear = (near.rightRoad - near.leftRoad) * 0.5;
  const roadHalfWidthFar = (far.rightRoad - far.leftRoad) * 0.5;
  const rightRumble =
    near.rightRumble + (far.rightRumble - near.rightRumble) * progress;

  return {
    centerX: near.centerX + (far.centerX - near.centerX) * progress,
    y: near.y + (far.y - near.y) * progress,
    rightRumble,
    roadHalfWidth:
      roadHalfWidthNear + (roadHalfWidthFar - roadHalfWidthNear) * progress,
  };
}

function getCollectibleProjection(flag, projected, roadPosition, canvas) {
  const distanceAhead = normalizeRoadPosition(flag.worldPosition - roadPosition);

  if (
    distanceAhead < COLLECTIBLE_NEAR_CLIP_DISTANCE ||
    distanceAhead > COLLECTIBLE_DRAW_DISTANCE
  ) {
    return null;
  }

  const projectedStep = distanceAhead / SEGMENT_LENGTH;
  const nearIndex = Math.floor(projectedStep);
  const farIndex = nearIndex + 1;

  if (nearIndex < 0 || farIndex >= projected.length) {
    return null;
  }

  const progress = projectedStep - nearIndex;
  const roadProjection = interpolateProjectedRoad(
    projected[nearIndex],
    projected[farIndex],
    progress,
  );
  const perspective = roadProjection.roadHalfWidth / (canvas.width * 0.52);

  return {
    x: roadProjection.centerX + flag.roadX * roadProjection.roadHalfWidth,
    y: roadProjection.y,
    scale: perspective,
  };
}

function drawFlag(context, flagProjection) {
  const poleHeight = 92 * flagProjection.scale;
  const poleWidth = Math.max(1.4, 5 * flagProjection.scale);
  const flagWidth = 48 * flagProjection.scale;
  const flagHeight = 31 * flagProjection.scale;
  const baseX = flagProjection.x;
  const baseY = flagProjection.y;
  const topY = baseY - poleHeight;

  context.fillStyle = COLORS.flagPole;
  context.fillRect(
    baseX - poleWidth * 0.5,
    topY,
    poleWidth,
    poleHeight,
  );

  drawPolygon(
    context,
    [
      { x: baseX + poleWidth * 0.5, y: topY },
      { x: baseX + poleWidth * 0.5 + flagWidth, y: topY + flagHeight * 0.24 },
      { x: baseX + poleWidth * 0.5, y: topY + flagHeight },
    ],
    COLORS.flagRed,
  );

  drawPolygon(
    context,
    [
      { x: baseX + poleWidth * 0.5, y: topY + flagHeight * 0.42 },
      {
        x: baseX + poleWidth * 0.5 + flagWidth * 0.54,
        y: topY + flagHeight * 0.5,
      },
      { x: baseX + poleWidth * 0.5, y: topY + flagHeight * 0.66 },
    ],
    COLORS.flagYellow,
  );
}

function drawCollectibles(context, canvas, projected, collectibles, roadPosition) {
  const visibleFlags = [];

  for (const flag of collectibles) {
    if (flag.collected) {
      continue;
    }

    const flagProjection = getCollectibleProjection(
      flag,
      projected,
      roadPosition,
      canvas,
    );

    if (flagProjection) {
      visibleFlags.push(flagProjection);
    }
  }

  visibleFlags.sort((first, second) => first.y - second.y);

  for (const flagProjection of visibleFlags) {
    drawFlag(context, flagProjection);
  }
}

function getPlayerRoadY(canvas, roadPosition) {
  const roadElevation = getRoadElevationAt(roadPosition);

  return canvas.height * PLAYER_BASE_Y_RATIO - roadElevation * PLAYER_ROAD_HEIGHT_SCALE;
}

function drawWheelTreadMotion(
  context,
  centerX,
  centerY,
  radiusX,
  radiusY,
  rotation,
) {
  const rotationProgress = (rotation / (Math.PI * 2)) % 1;

  context.save();
  context.translate(centerX, centerY);
  context.beginPath();
  context.ellipse(0, 0, radiusX, radiusY, 0, 0, Math.PI * 2);
  context.clip();
  context.lineCap = "round";
  context.strokeStyle = "rgba(10, 10, 1, 0.66)";
  context.lineWidth = 3.0;

  for (let treadIndex = 0; treadIndex < 6; treadIndex += 1) {
    const treadProgress = (treadIndex / 6 + rotationProgress) % 1;
    const treadY = (treadProgress - 0.5) * radiusY * 2.25;
    const widthFactor = Math.sqrt(
      Math.max(0, 1 - (treadY / radiusY) * (treadY / radiusY)),
    );
    const treadHalfWidth = radiusX * (0.26 + widthFactor * 0.56);

    context.globalAlpha = 0.28 + widthFactor * 0.62;
    context.beginPath();
    context.moveTo(-treadHalfWidth, treadY);
    context.lineTo(treadHalfWidth, treadY);
    context.stroke();
  }

  context.restore();
}

function drawPlayerWheelTreads(
  context,
  spriteX,
  carY,
  carWidth,
  carHeight,
  rotation,
) {
  const wheelRadiusX = carWidth * 0.085;
  const wheelRadiusY = carHeight * 0.22;
  const wheelY = carY + carHeight * 0.80;
  const leftWheelX = spriteX + carWidth * 0.095;
  const rightWheelX = spriteX + carWidth * 0.895;

  drawWheelTreadMotion(
    context,
    leftWheelX,
    wheelY,
    wheelRadiusX,
    wheelRadiusY,
    rotation,
  );
  drawWheelTreadMotion(
    context,
    rightWheelX,
    wheelY,
    wheelRadiusX,
    wheelRadiusY,
    rotation,
  );
}

function drawPlayer(context, canvas, player, elapsedTime, roadPosition) {
  const { width, height } = canvas;
  const roadCenterX = width * 0.5;
  const roadHalfWidth = width * 0.36;
  const carWidth = player.width;
  const carHeight = player.height;
  const carX = roadCenterX + player.x * roadHalfWidth - carWidth * 0.5;
  const carY = getPlayerRoadY(canvas, roadPosition) - carHeight;
  const lean = -player.steering * 8;
  const shake = player.isOffroad ? Math.sin(elapsedTime * 55) * 2 : 0;
  const spriteX = carX + lean + shake;
  const shadowCenterX = spriteX + carWidth * 0.5;
  const shadowCenterY = carY + carHeight * 0.95;
  const shadowCoreRadiusX = carWidth * 0.48;
  const shadowCoreRadiusY = carHeight * 0.15;
  const shadowSoftRadiusX = shadowCoreRadiusX + 25;
  const shadowSoftRadiusY = shadowCoreRadiusY + 5;

  context.save();
  context.translate(shadowCenterX, shadowCenterY);
  context.scale(1, shadowSoftRadiusY / shadowSoftRadiusX);
  context.filter = "blur(35px)";
  context.fillStyle = "rgba(8, 10, 14, 1)";
  context.beginPath();
  context.arc(0, 0, shadowSoftRadiusX, 0, Math.PI * 2);
  context.fill();
  context.restore();

  context.save();
  context.translate(shadowCenterX, shadowCenterY);
  context.scale(1, shadowCoreRadiusY / shadowCoreRadiusX);
  context.fillStyle = "rgba(8, 10, 14, 0.5)";
  context.beginPath();
  context.arc(0, 0, shadowCoreRadiusX, 0, Math.PI * 2);
  context.fill();
  context.restore();

  if (isPlayerSpriteLoaded) {
    context.drawImage(PLAYER_SPRITE, spriteX, carY, carWidth, carHeight);
    drawPlayerWheelTreads(
      context,
      spriteX,
      carY,
      carWidth,
      carHeight,
      player.wheelRotation,
    );

    return;
  }

  drawPolygon(
    context,
    [
      { x: carX + 12 + lean + shake, y: carY + carHeight },
      { x: carX + carWidth - 12 + lean + shake, y: carY + carHeight },
      { x: carX + carWidth - 21 - lean + shake, y: carY + 10 },
      { x: carX + 21 - lean + shake, y: carY + 10 },
    ],
    COLORS.car,
  );
}

export function renderScene(context, canvas, game) {
  const visibleSegments = getVisibleSegments(game.roadPosition);
  const projected = projectRoad(visibleSegments, canvas);

  context.clearRect(0, 0, canvas.width, canvas.height);
  drawBackground(context, canvas, visibleSegments, game.backgroundShift);
  drawRoad(context, canvas, projected);
  drawRoadsideTrees(context, canvas, projected, game.player.width);
  drawCollectibles(
    context,
    canvas,
    projected,
    game.collectibles,
    game.roadPosition,
  );
  drawPlayer(context, canvas, game.player, game.elapsedTime, game.roadPosition);
}
