import {
  DRAW_DISTANCE,
  SEGMENT_LENGTH,
  TRACK_LENGTH,
  getRoadElevationAt,
  getVisibleSegments,
  normalizeRoadPosition,
} from "./road.js";

export const COLLECTIBLE_DRAW_DISTANCE = SEGMENT_LENGTH * (DRAW_DISTANCE - 2);
export const COLLECTIBLE_NEAR_CLIP_DISTANCE = -SEGMENT_LENGTH * 7;
export const COLLECTIBLE_HORIZON_RATIO = 0.44;
export const ROAD_AREA_RATIO = 0.84;
export const CAMERA_LOWERING_METERS = 2;
export const FOREGROUND_SEGMENT_COUNT = 8;
export const PROJECTION_UNITS_PER_METER = 100;
export const COLLECTIBLE_PERSPECTIVE_FACTOR = 0.105;
export const REFERENCE_SCENE_WIDTH = 960;
export const REFERENCE_SCENE_HEIGHT = 540;
export const PLAYER_BASE_Y_RATIO = 0.87;
export const PLAYER_ROAD_HEIGHT_SCALE = 0.72;

export function getCameraRoadArea(viewportHeight) {
  const cameraLowering = CAMERA_LOWERING_METERS * PROJECTION_UNITS_PER_METER;
  return viewportHeight * (ROAD_AREA_RATIO - cameraLowering / REFERENCE_SCENE_HEIGHT);
}


export function projectRoad(visibleSegments, canvas, playerRoadX) {
  const { width, height } = canvas;
  const horizon = height * 0.44;
  const roadArea = getCameraRoadArea(height);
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
    const y = projectedY;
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

    if (item.step >= 0) {
      lateralOffset += curveSpeed;
      curveSpeed += item.segment.curve * 0.45;
    }
  }

  projected.playerRoadX = playerRoadX;
  return projected;
}


export function projectForegroundRoad(roadPosition, canvas, playerRoadX) {
  const foregroundPosition = roadPosition - FOREGROUND_SEGMENT_COUNT * SEGMENT_LENGTH;
  const foregroundSegments = getVisibleSegments(foregroundPosition, FOREGROUND_SEGMENT_COUNT - 1);

  for (const item of foregroundSegments) {
    item.step -= FOREGROUND_SEGMENT_COUNT;
    item.depth = item.step + 1 - item.segmentPercent;
  }

  return projectRoad(foregroundSegments, canvas, playerRoadX);
}


export function getCollectibleProjection(collectible, projected, roadPosition, canvas) {
  const wrappedDistance = normalizeRoadPosition(collectible.worldPosition - roadPosition);
  const distanceAhead = wrappedDistance > TRACK_LENGTH / 2 ? wrappedDistance - TRACK_LENGTH : wrappedDistance;

  if (
    distanceAhead < COLLECTIBLE_NEAR_CLIP_DISTANCE ||
    distanceAhead > COLLECTIBLE_DRAW_DISTANCE
  ) {
    return null;
  }

  const segmentPercent = normalizeRoadPosition(roadPosition) % SEGMENT_LENGTH / SEGMENT_LENGTH;
  const projectedStep = distanceAhead / SEGMENT_LENGTH + segmentPercent;
  const nearIndex = Math.floor(projectedStep);
  const farIndex = nearIndex + 1;
  const progress = projectedStep - nearIndex;
  const perspective = 1 / (1 + distanceAhead / SEGMENT_LENGTH * COLLECTIBLE_PERSPECTIVE_FACTOR);
  const roadHalfWidth = REFERENCE_SCENE_WIDTH * 0.52 * perspective;
  const horizon = canvas.height * COLLECTIBLE_HORIZON_RATIO;
  const roadArea = getCameraRoadArea(canvas.height);
  const elevation = getRoadElevationAt(roadPosition + distanceAhead);
  const continuousY = horizon + roadArea * perspective - elevation * perspective;

  const playerRoadX = projected.playerRoadX ?? 0;
  let curveOffset = 0;
  if (nearIndex >= 0 && farIndex < projected.length) {
    const near = projected[nearIndex];
    const far = projected[farIndex];
    const nearOffset = (near.centerX - canvas.width * 0.5) / near.roadHalfWidth + playerRoadX;
    const farOffset = (far.centerX - canvas.width * 0.5) / far.roadHalfWidth + playerRoadX;
    curveOffset = nearOffset + (farOffset - nearOffset) * progress;
  }
  const centerX = canvas.width * 0.5 + (curveOffset - playerRoadX) * roadHalfWidth;

  return {
    x: centerX + collectible.roadX * roadHalfWidth,
    y: continuousY,
    scale: perspective,
  };
}


export function getPlayerRoadY(canvas, roadPosition) {
  const roadElevation = getRoadElevationAt(roadPosition);

  return canvas.height * PLAYER_BASE_Y_RATIO - roadElevation * PLAYER_ROAD_HEIGHT_SCALE;
}

