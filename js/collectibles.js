import { SEGMENT_LENGTH, TRACK_LENGTH, normalizeRoadPosition } from "./road.js";

export const FLAG_SCORE = 100;
export const FLAG_PICKUP_ANIMATION_DURATION = 0.6;

const FLAG_PICKUP_DISTANCE = SEGMENT_LENGTH * 12.5;
const FLAG_COLLISION_DISTANCE = SEGMENT_LENGTH * 0.78;
const FLAG_COLLISION_RADIUS = 0.18;

const FLAG_SEGMENT_INTERVAL = 21;
const FLAG_LANE_POSITIONS = [-0.5, 0, 0.5];
const FLAG_COLORS = ["#ff00cc", "#FFD700", "#00eeff"];

function buildFlagLayout() {
  const totalSegments = Math.floor(TRACK_LENGTH / SEGMENT_LENGTH);
  const layout = [];

  for (let segmentIndex = 66; segmentIndex < totalSegments; segmentIndex += FLAG_SEGMENT_INTERVAL) {
    const laneIndex = Math.floor(Math.random() * FLAG_LANE_POSITIONS.length);
    const colorIndex = Math.floor(Math.random() * FLAG_COLORS.length);
    layout.push({
      segmentIndex,
      roadX: FLAG_LANE_POSITIONS[laneIndex],
      color: FLAG_COLORS[colorIndex],
    });
  }

  return layout;
}

const FLAG_LAYOUT = buildFlagLayout();

export function createCollectibles() {
  return FLAG_LAYOUT.map((flag, index) => ({
    id: index,
    segmentIndex: flag.segmentIndex,
    worldPosition: flag.segmentIndex * SEGMENT_LENGTH + SEGMENT_LENGTH * 0.5,
    roadX: flag.roadX,
    color: flag.color,
    collected: false,
    pickupAnimationTime: 0,
    pickupRoadPosition: 0,
  }));
}

export function resetCollectibles(collectibles) {
  for (const flag of collectibles) {
    flag.collected = false;
    flag.pickupAnimationTime = 0;
    flag.pickupRoadPosition = 0;
  }
}

export function updateCollectibleAnimations(collectibles, deltaTime) {
  for (const flag of collectibles) {
    if (flag.pickupAnimationTime <= 0) {
      continue;
    }

    flag.pickupAnimationTime = Math.max(0, flag.pickupAnimationTime - deltaTime);
  }
}

export function collectFlags(collectibles, player, roadPosition) {
  let collectedCount = 0;

  for (const flag of collectibles) {
    if (flag.collected) {
      continue;
    }

    const distanceFromPlayer = normalizeRoadPosition(
      flag.worldPosition - roadPosition,
    );
    const isNearPlayer =
      Math.abs(distanceFromPlayer - FLAG_PICKUP_DISTANCE) <=
      FLAG_COLLISION_DISTANCE;
    const isAlignedWithPlayer =
      Math.abs(flag.roadX - player.x) <=
      player.collisionRadius + FLAG_COLLISION_RADIUS;

    if (isNearPlayer && isAlignedWithPlayer) {
      flag.collected = true;
      flag.pickupAnimationTime = FLAG_PICKUP_ANIMATION_DURATION;
      flag.pickupRoadPosition = roadPosition;
      collectedCount += 1;
    }
  }

  return collectedCount * FLAG_SCORE;
}
