import { describe, expect, it } from "vitest";

import {
  createSolvedOrder,
  isSolved,
  shuffleTiles,
  swapTiles,
  TILE_COUNT,
} from "./puzzle";

describe("face puzzle order", () => {
  it("creates a solved 3 by 3 board", () => {
    const order = createSolvedOrder();

    expect(order).toHaveLength(TILE_COUNT);
    expect(isSolved(order)).toBe(true);
  });

  it("swaps exactly two tiles without mutating the original", () => {
    const original = createSolvedOrder();
    const swapped = swapTiles(original, 0, 8);

    expect(swapped).toEqual([8, 1, 2, 3, 4, 5, 6, 7, 0]);
    expect(original).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8]);
  });

  it("ignores an invalid swap", () => {
    const original = createSolvedOrder();

    expect(swapTiles(original, 2, 2)).toBe(original);
    expect(swapTiles(original, -1, 2)).toBe(original);
    expect(swapTiles(original, 2, TILE_COUNT)).toBe(original);
  });

  it("never returns an already solved shuffle", () => {
    const deterministicRandom = () => 0.999;
    const order = shuffleTiles(deterministicRandom);

    expect(isSolved(order)).toBe(false);
    expect([...order].sort()).toEqual(createSolvedOrder());
  });
});
