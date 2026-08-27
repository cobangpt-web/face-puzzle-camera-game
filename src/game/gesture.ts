export interface HandLandmarkPoint {
  x: number;
  y: number;
  z: number;
}

const INDEX_FINGER_MCP = 5;
const INDEX_FINGER_TIP = 8;
const PINKY_MCP = 17;
const THUMB_TIP = 4;
const PINCH_START_RATIO = 0.32;
const PINCH_RELEASE_RATIO = 0.48;
const LANDMARK_SMOOTHING = 0.55;
const MAX_TRACKING_JUMP = 0.28;

export function calculatePinchRatio(
  landmarks: readonly HandLandmarkPoint[],
): number {
  const indexTip = landmarks[INDEX_FINGER_TIP];
  const thumbTip = landmarks[THUMB_TIP];
  const indexMcp = landmarks[INDEX_FINGER_MCP];
  const pinkyMcp = landmarks[PINKY_MCP];

  if (!indexTip || !thumbTip || !indexMcp || !pinkyMcp) {
    return Number.POSITIVE_INFINITY;
  }

  const palmWidth = distance2d(indexMcp, pinkyMcp);
  if (palmWidth <= Number.EPSILON) return Number.POSITIVE_INFINITY;
  return distance2d(indexTip, thumbTip) / palmWidth;
}

export function resolvePinchState(
  wasPinching: boolean,
  landmarks: readonly HandLandmarkPoint[],
): boolean {
  const ratio = calculatePinchRatio(landmarks);
  return wasPinching
    ? ratio < PINCH_RELEASE_RATIO
    : ratio < PINCH_START_RATIO;
}

export function smoothLandmarks(
  previous: readonly HandLandmarkPoint[] | null,
  current: readonly HandLandmarkPoint[],
): readonly HandLandmarkPoint[] {
  if (!previous || previous.length !== current.length) {
    return current.map(copyPoint);
  }

  return current.map((point, index) => {
    const oldPoint = previous[index];
    if (!oldPoint) return copyPoint(point);
    return {
      x: interpolate(oldPoint.x, point.x),
      y: interpolate(oldPoint.y, point.y),
      z: interpolate(oldPoint.z, point.z),
    };
  });
}

export function hasTrackingJump(
  previous: readonly HandLandmarkPoint[] | null,
  current: readonly HandLandmarkPoint[],
): boolean {
  const previousTip = previous?.[INDEX_FINGER_TIP];
  const currentTip = current[INDEX_FINGER_TIP];
  if (!previousTip || !currentTip) return false;
  return distance2d(previousTip, currentTip) > MAX_TRACKING_JUMP;
}

function distance2d(
  first: HandLandmarkPoint,
  second: HandLandmarkPoint,
): number {
  return Math.hypot(first.x - second.x, first.y - second.y);
}

function interpolate(previous: number, current: number): number {
  return previous + (current - previous) * LANDMARK_SMOOTHING;
}

function copyPoint(point: HandLandmarkPoint): HandLandmarkPoint {
  return { x: point.x, y: point.y, z: point.z };
}
