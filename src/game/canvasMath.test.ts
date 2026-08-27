import { describe, expect, it } from "vitest";

import { getCoverCrop, getTileIndex, mapMirroredVideoPoint } from "./canvasMath";

describe("camera canvas math", () => {
  it("center crops a wide source into a square target", () => {
    expect(
      getCoverCrop(
        { width: 1920, height: 1080 },
        { width: 720, height: 720 },
      ),
    ).toEqual({ x: 420, y: 0, width: 1080, height: 1080 });
  });

  it("mirrors a video landmark into crop coordinates", () => {
    const mapped = mapMirroredVideoPoint(
      { x: 0.75, y: 0.5 },
      { width: 1280, height: 720 },
      { x: 160, y: 0, width: 960, height: 720 },
    );

    expect(mapped.x).toBeCloseTo(1 / 6);
    expect(mapped.y).toBe(0.5);
  });

  it("maps normalized points to tiles and rejects outside points", () => {
    expect(getTileIndex({ x: 0.7, y: 0.4 }, 3)).toBe(5);
    expect(getTileIndex({ x: 1, y: 0.5 }, 3)).toBeNull();
    expect(getTileIndex({ x: -0.01, y: 0.5 }, 3)).toBeNull();
  });
});
