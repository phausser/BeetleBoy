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
    addStraight(20);
    addCurve(30, 24, 30, 1.1, 0);
    addRollingHill(24, 2.3);
    addStraight(14);
    addCurve(34, 26, 34, -1.85, 0.6);
    addStraight(10);
    addCurve(32, 24, 32, 1.72, 0);
    addRollingHill(20, -2.1);
    addStraight(12);
    addCurve(28, 20, 28, -1.28, -0.7);
    addRollingHill(18, 1.8);
    addStraight(22);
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
