import { describe, expect, it } from "vitest";

import {
  calculatePinchRatio,
  hasTrackingJump,
  resolvePinchState,
  smoothLandmarks,
  type HandLandmarkPoint,
} from "./gesture";

describe("hand pinch gesture", () => {
  it("normalizes pinch distance by palm width", () => {
    expect(calculatePinchRatio(createHand(0.1, 0.4))).toBeCloseTo(0.25);
    expect(calculatePinchRatio(createHand(0.2, 0.8))).toBeCloseTo(0.25);
  });

  it("starts only below the tighter pinch threshold", () => {
    expect(resolvePinchState(false, createHand(0.12, 0.4))).toBe(true);
    expect(resolvePinchState(false, createHand(0.16, 0.4))).toBe(false);
  });

  it("uses hysteresis so a held pinch does not flicker", () => {
    const boundaryHand = createHand(0.16, 0.4);

    expect(resolvePinchState(false, boundaryHand)).toBe(false);
    expect(resolvePinchState(true, boundaryHand)).toBe(true);
    expect(resolvePinchState(true, createHand(0.2, 0.4))).toBe(false);
  });

  it("returns a safe non-pinch result for incomplete landmarks", () => {
    expect(calculatePinchRatio([])).toBe(Number.POSITIVE_INFINITY);
    expect(resolvePinchState(true, [])).toBe(false);
  });

  it("smooths landmark movement without mutating either frame", () => {
    const previous = createHand(0.1, 0.4);
    const current = previous.map((point) => ({ ...point, x: point.x + 0.2 }));
    const smoothed = smoothLandmarks(previous, current);

    expect(smoothed[0]?.x).toBeCloseTo(0.11);
    expect(previous[0]?.x).toBe(0);
    expect(current[0]?.x).toBe(0.2);
  });

  it("detects an implausible fingertip jump between tracked hands", () => {
    const previous = createHand(0.1, 0.4);
    const nearby = previous.map((point) => ({ ...point, x: point.x + 0.1 }));
    const switched = previous.map((point) => ({ ...point, x: point.x + 0.4 }));

    expect(hasTrackingJump(previous, nearby)).toBe(false);
    expect(hasTrackingJump(previous, switched)).toBe(true);
    expect(hasTrackingJump(null, switched)).toBe(false);
  });
});

function createHand(
  pinchDistance: number,
  palmWidth: number,
): HandLandmarkPoint[] {
  const points = Array.from({ length: 21 }, () => ({ x: 0, y: 0, z: 0 }));
  points[5] = { x: 0.3, y: 0.5, z: 0 };
  points[17] = { x: 0.3 + palmWidth, y: 0.5, z: 0 };
  points[4] = { x: 0.4, y: 0.35, z: 0 };
  points[8] = { x: 0.4 + pinchDistance, y: 0.35, z: 0 };
  return points;
}
