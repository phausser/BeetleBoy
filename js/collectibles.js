import { SEGMENT_LENGTH, TRACK_LENGTH, normalizeRoadPosition } from "./road.js";

export const FLAG_SCORE = 100;
export const FLAG_PICKUP_ANIMATION_DURATION = 0.6;

const FLAG_PICKUP_DISTANCE = SEGMENT_LENGTH * 12.5;
const FLAG_COLLISION_DISTANCE = SEGMENT_LENGTH * 0.78;
const FLAG_COLLISION_RADIUS = 0.18;
const PLAYER_COLLISION_DEPTH = SEGMENT_LENGTH * 0.24;
const ROCK_COLLISION_DEPTH = SEGMENT_LENGTH * 0.26;
const ROCK_COLLISION_RADIUS = 0.2;
const ROCK_IMPACT_COOLDOWN = 0.85;

const FLAG_SEGMENT_INTERVAL = 21;
const FLAG_LANE_POSITIONS = [-0.5, 0, 0.5];
const FLAG_COLORS = ["#e036be", "#ceff3d", "#2097ff"];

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
      distanceFromPlayer > FLAG_PICKUP_DISTANCE + FLAG_COLLISION_DISTANCE;

    if (!hasPlayerPassedFlag) {
      continue;
    }

    collectible.collected = false;
    collectible.pickupRoadPosition = 0;
  }
}

export function collectFlags(collectibles, player, roadPosition) {
  let collectedCount = 0;

  for (const collectible of collectibles) {
    if (collectible.type !== "flag" || collectible.collected) {
      continue;
    }

    const distanceFromPlayer = normalizeRoadPosition(
      collectible.worldPosition - roadPosition,
    );
    const isNearPlayer =
      Math.abs(distanceFromPlayer - FLAG_PICKUP_DISTANCE) <=
      FLAG_COLLISION_DISTANCE;
    const isAlignedWithPlayer =
      Math.abs(collectible.roadX - player.x) <=
      player.collisionRadius + FLAG_COLLISION_RADIUS;

    if (isNearPlayer && isAlignedWithPlayer) {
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
  const playerLeftEdge = player.x - player.collisionRadius;
  const playerRightEdge = player.x + player.collisionRadius;
  const playerBackEdge = FLAG_PICKUP_DISTANCE - PLAYER_COLLISION_DEPTH;
  const playerFrontEdge = FLAG_PICKUP_DISTANCE + PLAYER_COLLISION_DEPTH;

  for (const collectible of collectibles) {
    if (collectible.type !== "rock" || collectible.impactCooldownTime > 0) {
      continue;
    }

    const distanceFromPlayer = normalizeRoadPosition(
      collectible.worldPosition - roadPosition,
    );
    const rockLeftEdge = collectible.roadX - ROCK_COLLISION_RADIUS;
    const rockRightEdge = collectible.roadX + ROCK_COLLISION_RADIUS;
    const rockBackEdge = distanceFromPlayer - ROCK_COLLISION_DEPTH;
    const rockFrontEdge = distanceFromPlayer + ROCK_COLLISION_DEPTH;
    const hasHorizontalEdgeContact =
      playerRightEdge >= rockLeftEdge && playerLeftEdge <= rockRightEdge;
    const hasDepthEdgeContact =
      playerFrontEdge >= rockBackEdge && playerBackEdge <= rockFrontEdge;

    if (!hasHorizontalEdgeContact || !hasDepthEdgeContact) {
      continue;
    }

    collectible.impactCooldownTime = ROCK_IMPACT_COOLDOWN;
    sideDeltaSum += player.x - collectible.roadX;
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
