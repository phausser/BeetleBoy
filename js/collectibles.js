import { SEGMENT_LENGTH, normalizeRoadPosition } from "./road.js";

export const FLAG_SCORE = 100;

const FLAG_PICKUP_DISTANCE = SEGMENT_LENGTH * 12.5;
const FLAG_COLLISION_DISTANCE = SEGMENT_LENGTH * 0.78;
const FLAG_COLLISION_RADIUS = 0.18;

const FLAG_LAYOUT = [
  { segmentIndex: 18, roadX: 0 },
  { segmentIndex: 31, roadX: 0.42 },
  { segmentIndex: 45, roadX: -0.34 },
  { segmentIndex: 58, roadX: 0.2 },
  { segmentIndex: 71, roadX: -0.46 },
  { segmentIndex: 84, roadX: 0.36 },
  { segmentIndex: 98, roadX: -0.16 },
  { segmentIndex: 111, roadX: 0.48 },
  { segmentIndex: 124, roadX: -0.42 },
  { segmentIndex: 137, roadX: 0.12 },
  { segmentIndex: 150, roadX: 0.46 },
  { segmentIndex: 163, roadX: -0.5 },
  { segmentIndex: 176, roadX: 0.28 },
  { segmentIndex: 189, roadX: -0.22 },
  { segmentIndex: 202, roadX: 0.4 },
  { segmentIndex: 215, roadX: -0.34 },
  { segmentIndex: 228, roadX: 0.18 },
  { segmentIndex: 241, roadX: -0.46 },
];

export function createCollectibles() {
  return FLAG_LAYOUT.map((flag, index) => ({
    id: index,
    segmentIndex: flag.segmentIndex,
    worldPosition: flag.segmentIndex * SEGMENT_LENGTH + SEGMENT_LENGTH * 0.5,
    roadX: flag.roadX,
    collected: false,
  }));
}

export function resetCollectibles(collectibles) {
  for (const flag of collectibles) {
    flag.collected = false;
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
      collectedCount += 1;
    }
  }

  return collectedCount * FLAG_SCORE;
}
