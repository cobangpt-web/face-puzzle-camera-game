import { describe, expect, it } from "vitest";

import {
  advanceHandDrag,
  EMPTY_HAND_DRAG_SESSION,
  type HandDragSession,
} from "./handDrag";

const FIRST_TILE = { x: 0.1, y: 0.1 };
const LAST_TILE = { x: 0.9, y: 0.9 };

describe("hand drag state machine", () => {
  it("starts, moves, and drops a tile through pinch transitions", () => {
    const started = advanceHandDrag(
      EMPTY_HAND_DRAG_SESSION,
      { active: true, pinching: true, pointer: FIRST_TILE },
      3,
    );
    expect(started.action).toEqual({ type: "start", pointer: FIRST_TILE, tileIndex: 0 });

    const moved = advanceHandDrag(
      started.session,
      { active: true, pinching: true, pointer: LAST_TILE },
      3,
    );
    expect(moved.action).toEqual({ type: "move", pointer: LAST_TILE, tileIndex: 0 });

    const dropped = advanceHandDrag(
      moved.session,
      { active: true, pinching: false, pointer: LAST_TILE },
      3,
    );
    expect(dropped.action).toEqual({ type: "drop", fromIndex: 0, toIndex: 8 });
    expect(dropped.session).toEqual(EMPTY_HAND_DRAG_SESSION);
  });

  it("cancels a held tile when the hand disappears", () => {
    const holding: HandDragSession = { selectedTile: 4, wasPinching: true };
    const transition = advanceHandDrag(
      holding,
      { active: true, pinching: false, pointer: null },
      3,
    );

    expect(transition.action).toEqual({ type: "cancel" });
    expect(transition.session).toEqual(EMPTY_HAND_DRAG_SESSION);
  });

  it("does not start a drag outside the visible camera crop", () => {
    const transition = advanceHandDrag(
      EMPTY_HAND_DRAG_SESSION,
      { active: true, pinching: true, pointer: { x: -0.1, y: 0.5 } },
      3,
    );

    expect(transition.action).toEqual({ type: "none" });
    expect(transition.session).toEqual({ selectedTile: null, wasPinching: true });
  });

  it("drops safely outside without producing a destination", () => {
    const holding: HandDragSession = { selectedTile: 4, wasPinching: true };
    const transition = advanceHandDrag(
      holding,
      { active: true, pinching: false, pointer: { x: 1.1, y: 0.5 } },
      3,
    );

    expect(transition.action).toEqual({ type: "drop", fromIndex: 4, toIndex: null });
  });
});
