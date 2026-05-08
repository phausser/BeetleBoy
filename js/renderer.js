import {
  SEGMENT_LENGTH,
  TRACK_LENGTH,
  getRoadElevationAt,
  getVisibleSegments,
  normalizeRoadPosition,
} from "./road.js";
import { FLAG_PICKUP_ANIMATION_DURATION } from "./collectibles.js";

const COLORS = {
  skyTop: "#2090ff",
  skyBottom: "#abe0fd",
  //grassLight: "#54c270",
  //grassDark: "#44b260",
  grassLight: "#d4ae56",
  grassDark: "#be9637",
  distanceBrown: "#ff8844",
  mountainFar: "#4466bb",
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
  flagPole: "#FFD700",
  flagRed: "#FFD700",
  flagYellow: "#FFD700",
  car: "#ff426d",
  windshield: "#ffffff",
};

const BACKGROUND_DIRECTION_LOOKAHEAD = 40;
const START_STRIPE_THICKNESS = 1;
const START_STRIPE_SEGMENT_OFFSET = 16;
const TRACK_SEGMENT_COUNT = Math.floor(TRACK_LENGTH / SEGMENT_LENGTH);
const COLLECTIBLE_DRAW_DISTANCE = SEGMENT_LENGTH * 198;
const COLLECTIBLE_NEAR_CLIP_DISTANCE = SEGMENT_LENGTH;
const MOUNTAIN_FAR_PARALLAX = 0.0008;
const MOUNTAIN_NEAR_PARALLAX = 0.0028;
const MOUNTAIN_FAR_SIDE_RATIOS = [0.072, 0.058, 0.083, 0.064, 0.091, 0.061];
const MOUNTAIN_NEAR_SIDE_RATIOS = [0.104, 0.089, 0.119, 0.098, 0.129];
const COLLECTIBLE_HORIZON_RATIO = 0.44;
const COLLECTIBLE_ROAD_AREA_RATIO = 0.84;
const COLLECTIBLE_PERSPECTIVE_FACTOR = 0.105;
const BACKGROUND_HORIZON_RATIO = 0.50;
const GRASS_DISTANCE_SHADE_MIN = 0.15;
const ROAD_DISTANCE_SHADE_MIN = 0.20;
const FLAG_PICKUP_RISE_PIXELS = 100;
const FLAG_PICKUP_END_SCALE = 1 / 2;
const ROCK_BASE_RADIUS = 90;
const ROCK_MIN_RADIUS = 2.4;
const REFERENCE_SCENE_WIDTH = 960;
const REFERENCE_SCENE_HEIGHT = 540;
const PLAYER_BASE_Y_RATIO = 0.87;
const PLAYER_ROAD_HEIGHT_SCALE = 0.72;
const PLAYER_SPRITE = new Image();
let isPlayerSpriteLoaded = false;

PLAYER_SPRITE.src = "assets/images/buggy.png";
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
  coverageWidth,
  sideRatios,
  color,
  sizeReferenceWidth = coverageWidth,
) {
  const sideLengths = sideRatios.map((sideRatio) => sideRatio * sizeReferenceWidth);
  const tileWidth = sideLengths.reduce((sum, sideLength) => sum + sideLength, 0);
  const wrappedOffset = ((offset % tileWidth) + tileWidth) % tileWidth;
  let mountainX = -wrappedOffset - tileWidth;

  while (mountainX < coverageWidth + tileWidth) {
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

function createStartStripePoints(far, near, farY, nearY) {
  const stripeNearY = farY + (nearY - farY) * START_STRIPE_THICKNESS;
  const farLeftRoadX = interpolateSpanEdge(far, near, "leftRoad", farY);
  const farRightRoadX = interpolateSpanEdge(far, near, "rightRoad", farY);
  const stripeLeftRoadX = interpolateSpanEdge(far, near, "leftRoad", stripeNearY);
  const stripeRightRoadX = interpolateSpanEdge(far, near, "rightRoad", stripeNearY);

  return createEdgeQuad(
    farLeftRoadX,
    farRightRoadX,
    stripeRightRoadX,
    stripeLeftRoadX,
    farY,
    stripeNearY,
  );
}

function createRoadSpan(far, near) {
  const isLightSegment = near.color === 0;
  const farY = far.y - 1.2;
  const nearY = near.y + 1.2;
  const normalizedSegmentIndex =
    ((near.worldIndex % TRACK_SEGMENT_COUNT) + TRACK_SEGMENT_COUNT) % TRACK_SEGMENT_COUNT;
  const startStripeSegmentIndex =
    ((START_STRIPE_SEGMENT_OFFSET % TRACK_SEGMENT_COUNT) + TRACK_SEGMENT_COUNT)
    % TRACK_SEGMENT_COUNT;
  const hasStartStripe = normalizedSegmentIndex === startStripeSegmentIndex;

  return {
    farY,
    nearY,
    hasStartStripe,
    grassColor: !isLightSegment ? COLORS.grassLight : COLORS.grassDark,
    rumbleColor: !isLightSegment ? COLORS.rumbleLight : COLORS.rumbleDark,
    roadColor: !isLightSegment ? COLORS.roadLight : COLORS.roadDark,
    laneColor: COLORS.lane,
    rumblePoints: createRumbleStripPoints(far, near, farY, nearY),
    roadPoints: createRoadSurfacePoints(far, near, farY, nearY),
    lanePoints: !isLightSegment ? createLaneStripePoints(far, near) : null,
    startStripePoints: hasStartStripe
      ? createStartStripePoints(far, near, farY, nearY)
      : null,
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
  const normalizedMountainWidth = 960;
  const sky = context.createLinearGradient(0, 0, 0, horizon);

  sky.addColorStop(0, COLORS.skyTop);
  sky.addColorStop(1, COLORS.skyBottom);
  context.fillStyle = sky;
  context.fillRect(0, 0, width, horizon);

  drawMountainLayer(
    context,
    farParallax + farDirectionOffset,
    horizon,
    width,
    MOUNTAIN_FAR_SIDE_RATIOS,
    COLORS.mountainFar,
    normalizedMountainWidth,
  );
  drawMountainLayer(
    context,
    nearParallax + nearDirectionOffset,
    horizon,
    width,
    MOUNTAIN_NEAR_SIDE_RATIOS,
    COLORS.mountainNear,
    normalizedMountainWidth,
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

function projectRoad(visibleSegments, canvas, playerRoadX) {
  const { width, height } = canvas;
  const horizon = height * 0.44;
  const roadArea = height * 0.84;
  // screenBottom extends beyond visible area to prevent background gap at large viewports.
  // Buffer is proportional to viewport height (approximately 14.8% of height for 540px baseline).
  const screenBottom = height * 1.148;
  const projected = [];
  let lateralOffset = 0;
  let curveSpeed = 0;

  for (const item of visibleSegments) {
    const perspective = 1 / (1 + item.depth * 0.105);
    const roadHalfWidth = REFERENCE_SCENE_WIDTH * 0.52 * perspective;
    const rumbleWidth = REFERENCE_SCENE_WIDTH * 0.075 * perspective;
    const laneWidth = REFERENCE_SCENE_WIDTH * 0.024 * perspective;
    const playerCameraOffset = -playerRoadX * roadHalfWidth;
    const projectedY =
      horizon + roadArea * perspective - item.segment.elevation * perspective;
    const y = item.step === 0 ? Math.max(projectedY, screenBottom) : projectedY;
    const centerX = width * 0.5 + lateralOffset * perspective + playerCameraOffset;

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
    span.shadedWhiteRumbleColor = shadeHexColor(
      COLORS.rumbleLight,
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
    if (span.startStripePoints) {
      drawPolygon(context, span.startStripePoints, span.shadedWhiteRumbleColor);
    }
  }

  for (const span of spans) {
    if (span.lanePoints) {
      drawPolygon(context, span.lanePoints, span.shadedLaneColor);
    }
  }

  return { topSpanY, bottomSpanY };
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

function getCollectibleProjection(collectible, projected, roadPosition, canvas) {
  const distanceAhead = normalizeRoadPosition(collectible.worldPosition - roadPosition);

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

  // Compute Y and scale continuously from distanceAhead to avoid the
  // segment-boundary jump caused by segmentPercent wrapping in projected[].
  const continuousDepth = Math.max(0.2, distanceAhead / SEGMENT_LENGTH);
  const perspective = 1 / (1 + continuousDepth * COLLECTIBLE_PERSPECTIVE_FACTOR);
  const roadHalfWidth = REFERENCE_SCENE_WIDTH * 0.52 * perspective;
  const horizon = canvas.height * COLLECTIBLE_HORIZON_RATIO;
  const roadArea = canvas.height * COLLECTIBLE_ROAD_AREA_RATIO;
  const elevation = getRoadElevationAt(roadPosition + distanceAhead);
  const continuousY = horizon + roadArea * perspective - elevation * perspective;

  // Use the projected array only for centerX (handles curve lateral offsets).
  const centerX =
    projected[nearIndex].centerX +
    (projected[farIndex].centerX - projected[nearIndex].centerX) * progress;

  return {
    x: centerX + collectible.roadX * roadHalfWidth,
    y: continuousY,
    scale: perspective,
  };
}

function drawFlag(context, collectibleProjection, elapsedTime, animationState = null) {
  const animationScale = animationState?.scale ?? 1;
  const baseScale = collectibleProjection.scale * animationScale;
  const poleHeight = 118 * baseScale;
  const poleWidth = Math.max(2.2, 8 * baseScale);
  const flagHeight = 32 * baseScale;
  const flagWidth = flagHeight * 2;
  const baseX = collectibleProjection.x;
  const baseY = collectibleProjection.y + (animationState?.offsetY ?? 0);
  const topY = baseY - poleHeight;
  const poleLeft = baseX - poleWidth * 0.5;
  const poleRight = baseX + poleWidth * 0.5;
  const windOffset = Math.sin(elapsedTime * 4.8) * flagHeight * 0.32;
  const tipX = poleRight + flagWidth;
  const tipY = topY + flagHeight * 0.5 + windOffset;

  const shadowRadiusX = poleWidth * 2.8;
  const shadowRadiusY = poleWidth * 0.7;

  context.save();
  context.globalAlpha = animationState?.opacity ?? 1;

  context.save();
  context.translate(baseX, baseY);
  context.scale(1, shadowRadiusY / shadowRadiusX);
  context.filter = "blur(6px)";
  context.fillStyle = "rgba(8, 10, 14, 1)";
  context.beginPath();
  context.arc(0, 0, shadowRadiusX, 0, Math.PI * 2);
  context.fill();
  context.restore();

  context.save();
  context.translate(baseX, baseY);
  context.scale(1, shadowRadiusY / shadowRadiusX);
  context.fillStyle = "rgba(8, 10, 14, 0.5)";
  context.beginPath();
  context.arc(0, 0, shadowRadiusX * 0.55, 0, Math.PI * 2);
  context.fill();
  context.restore();

  drawPolygon(
    context,
    [
      { x: poleLeft, y: baseY },
      { x: poleRight, y: baseY },
      { x: poleRight, y: topY + flagHeight },
      { x: tipX, y: tipY },
      { x: poleRight, y: topY },
      { x: poleLeft, y: topY },
    ],
    collectibleProjection.color,
  );

  context.restore();
}

function drawRock(context, collectibleProjection, animationState = null) {
  const animationScale = animationState?.scale ?? 1;
  const radius = Math.max(
    ROCK_MIN_RADIUS,
    ROCK_BASE_RADIUS * collectibleProjection.scale * animationScale,
  );
  const baseY = collectibleProjection.y;
  const centerX = collectibleProjection.x;
  const centerY = baseY - radius / 3;
  const shadowRadiusX = radius * 0.95;
  const shadowRadiusY = radius * 0.24;
  const clipTopY = centerY - radius;
  const clipBottomY = baseY;

  context.save();

  context.save();
  context.translate(centerX, baseY);
  context.scale(1, shadowRadiusY / shadowRadiusX);
  context.filter = "blur(5px)";
  context.fillStyle = "rgba(8, 10, 14, 0.72)";
  context.beginPath();
  context.arc(0, 0, shadowRadiusX, 0, Math.PI * 2);
  context.fill();
  context.restore();

  context.save();
  context.beginPath();
  context.rect(centerX - radius, clipTopY, radius * 2, clipBottomY - clipTopY);
  context.clip();

  const highlightX = centerX - radius * 0.5;
  const highlightY = centerY - radius * 0.5;
  const rockGradient = context.createRadialGradient(
    highlightX,
    highlightY,
    0,
    highlightX,
    highlightY,
    radius * 1.65,
  );
  rockGradient.addColorStop(0, "#555555");
  rockGradient.addColorStop(1, "#222222");

  context.fillStyle = rockGradient;
  context.beginPath();
  context.arc(centerX, centerY, radius, 0, Math.PI * 2);
  context.fill();
  context.restore();

  context.strokeStyle = "#222222";
  context.lineWidth = Math.max(0.8, radius * 0.08);
  context.beginPath();
  context.moveTo(centerX - radius * 0.943, baseY);
  context.lineTo(centerX + radius * 0.943, baseY);
  context.stroke();

  context.restore();
}

function drawCollectibles(context, canvas, projected, collectibles, roadPosition, elapsedTime, topSpanY, bottomSpanY) {
  const visibleCollectibles = [];

  for (const collectible of collectibles) {
    const hasPickupAnimation = collectible.pickupAnimationTime > 0;

    if (collectible.collected && !hasPickupAnimation) {
      continue;
    }

    const projectionRoadPosition = hasPickupAnimation
      ? collectible.pickupRoadPosition
      : roadPosition;

    const collectibleProjection = getCollectibleProjection(
      collectible,
      projected,
      projectionRoadPosition,
      canvas,
    );

    if (collectibleProjection) {
      const shadeFactor = getDistanceShadeFactor(
        collectibleProjection.y,
        topSpanY,
        bottomSpanY,
        ROAD_DISTANCE_SHADE_MIN,
      );
      const pickupAnimationProgress = hasPickupAnimation
        ? 1 - collectible.pickupAnimationTime / FLAG_PICKUP_ANIMATION_DURATION
        : 0;
      const animatedScale = hasPickupAnimation
        ? 1 + (FLAG_PICKUP_END_SCALE - 1) * pickupAnimationProgress
        : 1;
      const animatedOffsetY = hasPickupAnimation
        ? -FLAG_PICKUP_RISE_PIXELS * pickupAnimationProgress
        : 0;
      const animatedOpacity = hasPickupAnimation
        ? 1 - pickupAnimationProgress
        : 1;

      const color = collectible.type === "rock"
        ? "#8f9399"
        : shadeHexColor(collectible.color, shadeFactor * 0.75 + 0.25, COLORS.distanceBrown, 0.24);

      visibleCollectibles.push({
        ...collectibleProjection,
        type: collectible.type,
        color,
        animationState: {
          scale: animatedScale,
          offsetY: animatedOffsetY,
          opacity: animatedOpacity,
        },
      });
    }
  }

  visibleCollectibles.sort((first, second) => first.y - second.y);

  for (const collectibleProjection of visibleCollectibles) {
    if (collectibleProjection.type === "rock") {
      drawRock(context, collectibleProjection, collectibleProjection.animationState);
      continue;
    }

    drawFlag(
      context,
      collectibleProjection,
      elapsedTime,
      collectibleProjection.animationState,
    );
  }
}

function getPlayerRoadY(canvas, roadPosition) {
  const roadElevation = getRoadElevationAt(roadPosition);

  return canvas.height * PLAYER_BASE_Y_RATIO - roadElevation * PLAYER_ROAD_HEIGHT_SCALE;
}

function getPlayerRenderSize(player) {
  const carWidth = player.width;

  if (!isPlayerSpriteLoaded || PLAYER_SPRITE.naturalWidth === 0) {
    return {
      carWidth,
      carHeight: player.height,
    };
  }

  return {
    carWidth,
    carHeight: carWidth * (PLAYER_SPRITE.naturalHeight / PLAYER_SPRITE.naturalWidth),
  };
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
  const { width } = canvas;
  const playerCenterX = width * 0.5;
  const { carWidth, carHeight } = getPlayerRenderSize(player);
  const carX = playerCenterX - carWidth * 0.5;
  const carY = getPlayerRoadY(canvas, roadPosition) - carHeight;
  const shakeY = player.isOffroad ? Math.sin(elapsedTime * 55) * 2 : 0;
  const spriteX = carX;
  const spriteY = carY + shakeY;
  const shadowCenterX = spriteX + carWidth * 0.5;
  const shadowCenterY = spriteY + carHeight * 0.95;
  const shadowCoreRadiusX = carWidth * 0.48;
  const shadowCoreRadiusY = carHeight * 0.15;
  // Shadow soft radius is proportional to car dimensions for consistent appearance at all scales.
  const shadowSoftRadiusX = shadowCoreRadiusX + carWidth * 0.245;
  const shadowSoftRadiusY = shadowCoreRadiusY + carHeight * 0.062;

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
    context.drawImage(PLAYER_SPRITE, spriteX, spriteY, carWidth, carHeight);
    drawPlayerWheelTreads(
      context,
      spriteX,
      spriteY,
      carWidth,
      carHeight,
      player.wheelRotation,
    );

    return;
  }
}

export function renderScene(context, canvas, game, viewportState) {
  const dpr = viewportState?.dpr || 1;
  const viewportWidth = viewportState?.width || (canvas.width / dpr);
  const viewportHeight = viewportState?.height || (canvas.height / dpr);
  const sceneScale = viewportState?.scale || viewportHeight / REFERENCE_SCENE_HEIGHT;
  const sceneWidth = viewportWidth / sceneScale;
  const logicalCanvas = { width: sceneWidth, height: REFERENCE_SCENE_HEIGHT };
  const visibleSegments = getVisibleSegments(game.roadPosition);
  const projected = projectRoad(visibleSegments, logicalCanvas, game.player.x);

  context.save();
  context.setTransform(1, 0, 0, 1, 0, 0);
  context.clearRect(0, 0, canvas.width, canvas.height);
  context.setTransform(dpr * sceneScale, 0, 0, dpr * sceneScale, 0, 0);

  context.clearRect(0, 0, logicalCanvas.width, logicalCanvas.height);
  drawBackground(context, logicalCanvas, visibleSegments, game.backgroundShift);
  const { topSpanY, bottomSpanY } = drawRoad(context, logicalCanvas, projected);
  drawCollectibles(
    context,
    logicalCanvas,
    projected,
    game.collectibles,
    game.roadPosition,
    game.elapsedTime,
    topSpanY,
    bottomSpanY,
  );
  drawPlayer(context, logicalCanvas, game.player, game.elapsedTime, game.roadPosition);

  context.restore();
}
