import {
  projectRoad,
  getCollectibleProjection,
  getPlayerRoadY,
  REFERENCE_SCENE_WIDTH,
  REFERENCE_SCENE_HEIGHT,
} from "./projection.js";
import { SEGMENT_LENGTH, TRACK_LENGTH, normalizeRoadPosition, getVisibleSegments } from "./road.js";

export const FLAG_SCORE = 100;
export const FLAG_PICKUP_ANIMATION_DURATION = 0.6;

const ROCK_IMPACT_COOLDOWN = 0.85;

const FLAG_SEGMENT_INTERVAL = 21;
const FLAG_LANE_POSITIONS = [-0.5, 0, 0.5];
const FLAG_COLORS = ["#e036be", "#ceff3d", "#2097ff"];

const PLAYER_CONTACT_HALF_DEPTH = 18;
const FLAG_CONTACT_RADIUS = 8;
const ROCK_CONTACT_RADIUS = 90;

function createCollisionView(player, roadPosition) {
  const canvas = { width: REFERENCE_SCENE_WIDTH, height: REFERENCE_SCENE_HEIGHT };
  return {
    canvas,
    projected: projectRoad(getVisibleSegments(roadPosition), canvas, player.x),
    playerY: getPlayerRoadY(canvas, roadPosition) - 10,
  };
}

function getCollectibleContact(collectible, player, roadPosition, view) {
  const projection = getCollectibleProjection(collectible, view.projected, roadPosition, view.canvas);
  if (!projection) return null;

  const isRock = collectible.type === "rock";
  const radius = (isRock ? ROCK_CONTACT_RADIUS : FLAG_CONTACT_RADIUS) * projection.scale;
  const halfDepth = PLAYER_CONTACT_HALF_DEPTH + (isRock ? radius * 0.24 : 0);
  const sideDelta = view.canvas.width * 0.5 - projection.x;
  const overlaps = Math.abs(sideDelta) <= player.width * 0.42 + radius
    && Math.abs(projection.y - view.playerY) <= halfDepth;
  return overlaps ? { sideDelta } : null;
}

function buildCollectibleLayout() {
  const totalSegments = Math.floor(TRACK_LENGTH / SEGMENT_LENGTH);
  const layout = [];
  let collectibleOrder = 0;

  for (let segmentIndex = 66; segmentIndex < totalSegments; segmentIndex += FLAG_SEGMENT_INTERVAL) {
    const laneIndex = Math.floor(Math.random() * FLAG_LANE_POSITIONS.length);
    const isFlag = collectibleOrder % 2 === 0;
    const colorIndex = Math.floor(Math.random() * FLAG_COLORS.length);
    layout.push({
      type: isFlag ? "flag" : "rock",
      segmentIndex,
      roadX: FLAG_LANE_POSITIONS[laneIndex],
      color: isFlag ? FLAG_COLORS[colorIndex] : "#8f9399",
    });
    collectibleOrder += 1;
  }

  return layout;
}

const COLLECTIBLE_LAYOUT = buildCollectibleLayout();

export function createCollectibles() {
  return COLLECTIBLE_LAYOUT.map((collectible, index) => ({
    id: index,
    type: collectible.type,
    segmentIndex: collectible.segmentIndex,
    worldPosition: collectible.segmentIndex * SEGMENT_LENGTH + SEGMENT_LENGTH * 0.5,
    roadX: collectible.roadX,
    color: collectible.color,
    collected: false,
    pickupAnimationTime: 0,
    pickupRoadPosition: 0,
    impactCooldownTime: 0,
  }));
}

export function resetCollectibles(collectibles) {
  for (const collectible of collectibles) {
    collectible.collected = false;
    collectible.pickupAnimationTime = 0;
    collectible.pickupRoadPosition = 0;
    collectible.impactCooldownTime = 0;
  }
}

export function updateCollectibleAnimations(collectibles, deltaTime, roadPosition) {
  for (const collectible of collectibles) {
    if (collectible.pickupAnimationTime > 0) {
      collectible.pickupAnimationTime = Math.max(0, collectible.pickupAnimationTime - deltaTime);
    }

    collectible.impactCooldownTime = Math.max(0, collectible.impactCooldownTime - deltaTime);

    if (collectible.type !== "flag" || !collectible.collected || collectible.pickupAnimationTime > 0) {
      continue;
    }

    const distanceFromPlayer = normalizeRoadPosition(
      collectible.worldPosition - roadPosition,
    );
    const hasPlayerPassedFlag =
      distanceFromPlayer > TRACK_LENGTH / 2;

    if (!hasPlayerPassedFlag) {
      continue;
    }

    collectible.collected = false;
    collectible.pickupRoadPosition = 0;
  }
}

export function collectFlags(collectibles, player, roadPosition) {
  let collectedCount = 0;
  const view = createCollisionView(player, roadPosition);

  for (const collectible of collectibles) {
    if (collectible.type !== "flag" || collectible.collected) {
      continue;
    }

    if (getCollectibleContact(collectible, player, roadPosition, view)) {
      collectible.collected = true;
      collectible.pickupAnimationTime = FLAG_PICKUP_ANIMATION_DURATION;
      collectible.pickupRoadPosition = roadPosition;
      collectedCount += 1;
    }
  }

  return collectedCount * FLAG_SCORE;
}

export function collideWithRocks(collectibles, player, roadPosition) {
  let rockHitCount = 0;
  let sideDeltaSum = 0;
  const view = createCollisionView(player, roadPosition);

  for (const collectible of collectibles) {
    if (collectible.type !== "rock" || collectible.impactCooldownTime > 0) {
      continue;
    }

    const contact = getCollectibleContact(collectible, player, roadPosition, view);
    if (!contact) {
      continue;
    }

    collectible.impactCooldownTime = ROCK_IMPACT_COOLDOWN;
    sideDeltaSum += contact.sideDelta;
    rockHitCount += 1;
  }

  if (rockHitCount === 0) {
    return {
      hitCount: 0,
      direction: 0,
    };
  }

  const fallbackDirection =
    Math.abs(player.speedX) > 0.02
      ? Math.sign(player.speedX)
      : Math.sign(player.steering);
  const resolvedDirection =
    Math.abs(sideDeltaSum) > 0.0001
      ? Math.sign(sideDeltaSum)
      : fallbackDirection || 1;

  return {
    hitCount: rockHitCount,
    direction: resolvedDirection,
  };
}
