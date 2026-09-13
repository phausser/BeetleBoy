export const SEGMENT_LENGTH = 250;
export const DRAW_DISTANCE = 100;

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
    elevationFrom = elevation,
    elevationTo = elevationFrom,
  ) {
    if (count <= 0) {
      return;
    }

    const maxIndex = Math.max(1, count - 1);

    for (let index = 0; index < count; index += 1) {
      const progress = smoothStep(index / maxIndex);
      const curve = curveFrom + (curveTo - curveFrom) * progress;

      elevation = elevationFrom + (elevationTo - elevationFrom) * progress;
      segments.push({
        index: segments.length,
        curve,
        elevation,
        color: Math.floor(segments.length / 3) % 2,
      });
    }

    elevation = elevationTo;
  }

  function getCurrentCurve() {
    return segments.length > 0 ? segments[segments.length - 1].curve : 0;
  }

  function addStraight(count) {
    addSection(count, getCurrentCurve(), 0);
  }

  function addCurve(enterCount, holdCount, exitCount, peakCurve) {
    addSection(enterCount, getCurrentCurve(), peakCurve);
    addSection(holdCount, peakCurve, peakCurve);
    addSection(exitCount, peakCurve, 0);
  }

  function addRollingHill(enterCount, holdCount, exitCount, elevationDelta) {
    const currentCurve = getCurrentCurve();
    const startElevation = elevation;
    const peakElevation = elevation + elevationDelta;

    addSection(
      enterCount,
      currentCurve,
      currentCurve,
      startElevation,
      peakElevation,
    );
    addSection(
      holdCount,
      currentCurve,
      currentCurve,
      peakElevation,
      peakElevation,
    );
    addSection(
      exitCount,
      currentCurve,
      currentCurve,
      peakElevation,
      startElevation,
    );
  }

  function buildTestTrack() {
    addStraight(18);
    addRollingHill(22, 8, 22, 72);
    addCurve(30, 24, 30, 1.1);
    addRollingHill(20, 8, 22, -60);
    addStraight(10);
    addRollingHill(14, 6, 14, 36);
    addCurve(34, 26, 34, -1.85);
    addRollingHill(20, 10, 20, 56);
    addStraight(10);
    addCurve(32, 24, 32, 1.72);
    addRollingHill(22, 8, 22, -76);
    addStraight(12);
    addRollingHill(16, 6, 16, 44);
    addCurve(28, 20, 28, -1.28);
    addRollingHill(20, 8, 20, -52);
    addStraight(8);
    addRollingHill(18, 8, 18, 48);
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

export function getRoadElevationAt(position) {
  const normalizedPosition = normalizeRoadPosition(position);
  const index = Math.floor(normalizedPosition / SEGMENT_LENGTH);
  const nextIndex = (index + 1) % roadSegments.length;
  const segmentPercent =
    (normalizedPosition % SEGMENT_LENGTH) / SEGMENT_LENGTH;
  const elevation = roadSegments[index].elevation;
  const nextElevation = roadSegments[nextIndex].elevation;

  return elevation + (nextElevation - elevation) * segmentPercent;
}

export function getVisibleSegments(position, drawDistance = DRAW_DISTANCE) {
  const normalizedPosition = normalizeRoadPosition(position);
  const baseWorldIndex = Math.floor(position / SEGMENT_LENGTH);
  const baseIndex =
    ((baseWorldIndex % roadSegments.length) + roadSegments.length) % roadSegments.length;
  const segmentPercent =
    (normalizedPosition % SEGMENT_LENGTH) / SEGMENT_LENGTH;
  const visibleSegments = [];

  for (let step = 0; step <= drawDistance; step += 1) {
    const index = (baseIndex + step) % roadSegments.length;

    visibleSegments.push({
      step,
      worldIndex: baseWorldIndex + step,
      segmentPercent,
      depth: Math.max(0.2, step + 1 - segmentPercent),
      segment: roadSegments[index],
    });
  }

  return visibleSegments;
}
