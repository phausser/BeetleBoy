export const SEGMENT_LENGTH = 150;
export const DRAW_DISTANCE = 450;

function makeRoad() {
  const segments = [];
  let elevation = 0;

  function addSection(count, curve, hillStep) {
    for (let index = 0; index < count; index += 1) {
      elevation += hillStep;
      segments.push({
        index: segments.length,
        curve,
        elevation,
        color: Math.floor(segments.length / 3) % 2,
      });
    }
  }

  addSection(22, 0, 0);
  addSection(28, 0.72, 0);
  addSection(18, 0.2, 4.8);
  addSection(18, 0, 0);
  addSection(30, -0.82, -1.4);
  addSection(20, -0.2, -4.2);
  addSection(18, 0, 0);
  addSection(24, 0.58, 2.8);
  addSection(22, 0, -2.6);
  addSection(18, -0.42, 0);
  addSection(26, 0, 0);

  return segments;
}

export const roadSegments = makeRoad();
export const TRACK_LENGTH = roadSegments.length * SEGMENT_LENGTH;

export function normalizeRoadPosition(position) {
  return ((position % TRACK_LENGTH) + TRACK_LENGTH) % TRACK_LENGTH;
}

export function getRoadCurveAt(position) {
  const normalizedPosition = normalizeRoadPosition(position);
  const index = Math.floor(normalizedPosition / SEGMENT_LENGTH);

  return roadSegments[index].curve;
}

export function getVisibleSegments(position, drawDistance = DRAW_DISTANCE) {
  const normalizedPosition = normalizeRoadPosition(position);
  const baseIndex = Math.floor(normalizedPosition / SEGMENT_LENGTH);
  const segmentPercent =
    (normalizedPosition % SEGMENT_LENGTH) / SEGMENT_LENGTH;
  const visibleSegments = [];

  for (let step = 0; step <= drawDistance; step += 1) {
    const index = (baseIndex + step) % roadSegments.length;

    visibleSegments.push({
      step,
      worldIndex: baseIndex + step,
      segmentPercent,
      depth: Math.max(0.2, step + 1 - segmentPercent),
      segment: roadSegments[index],
    });
  }

  return visibleSegments;
}
