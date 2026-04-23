export const SEGMENT_LENGTH = 150;
export const DRAW_DISTANCE = 450;

function smoothStep(progress) {
  return progress * progress * (3 - 2 * progress);
}

function makeRoad() {
  const segments = [];
  let elevation = 0;

  function addSection(
    count,
    curveFrom,
    curveTo,
    hillStepFrom = 0,
    hillStepTo = hillStepFrom,
  ) {
    if (count <= 0) {
      return;
    }

    const maxIndex = Math.max(1, count - 1);

    for (let index = 0; index < count; index += 1) {
      const progress = smoothStep(index / maxIndex);
      const curve = curveFrom + (curveTo - curveFrom) * progress;
      const hillStep = hillStepFrom + (hillStepTo - hillStepFrom) * progress;

      elevation += hillStep;
      segments.push({
        index: segments.length,
        curve,
        elevation,
        color: Math.floor(segments.length / 3) % 2,
      });
    }
  }

  function getCurrentCurve() {
    return segments.length > 0 ? segments[segments.length - 1].curve : 0;
  }

  function addStraight(count) {
    addSection(count, getCurrentCurve(), 0);
  }

  function addCurve(enterCount, holdCount, exitCount, peakCurve, hillStep = 0) {
    addSection(enterCount, getCurrentCurve(), peakCurve, hillStep, hillStep);
    addSection(holdCount, peakCurve, peakCurve, hillStep, hillStep);
    addSection(exitCount, peakCurve, 0, hillStep, hillStep);
  }

  function addRollingHill(count, peakHillStep) {
    const upCount = Math.max(1, Math.floor(count * 0.5));
    const downCount = Math.max(1, count - upCount);
    const currentCurve = getCurrentCurve();

    addSection(upCount, currentCurve, currentCurve, 0, peakHillStep);
    addSection(downCount, currentCurve, currentCurve, peakHillStep, -peakHillStep);
  }

  function buildTestTrack() {
    addStraight(24);
    addCurve(18, 10, 18, 0.38, 0);
    addRollingHill(24, 2.4);
    addStraight(16);
    addCurve(16, 12, 16, -0.56, 0.7);
    addRollingHill(22, -2.2);
    addStraight(12);
    addCurve(20, 14, 20, 0.74, 0);
    addStraight(14);
    addCurve(14, 10, 14, -0.34, -0.8);
    addRollingHill(20, 2);
    addStraight(28);
  }

  buildTestTrack();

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
