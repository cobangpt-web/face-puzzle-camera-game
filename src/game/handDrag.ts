import { getTileIndex, type NormalizedPoint } from "./canvasMath";

export interface HandDragSession {
  selectedTile: number | null;
  wasPinching: boolean;
}

export interface HandDragInput {
  active: boolean;
  pinching: boolean;
  pointer: NormalizedPoint | null;
}

export type HandDragAction =
  | { type: "cancel" }
  | { type: "drop"; fromIndex: number; toIndex: number | null }
  | { type: "move"; pointer: NormalizedPoint; tileIndex: number }
  | { type: "none" }
  | { type: "start"; pointer: NormalizedPoint; tileIndex: number };

export interface HandDragTransition {
  action: HandDragAction;
  session: HandDragSession;
}

export const EMPTY_HAND_DRAG_SESSION: HandDragSession = {
  selectedTile: null,
  wasPinching: false,
};

export function advanceHandDrag(
  session: HandDragSession,
  input: HandDragInput,
  gridSize: number,
): HandDragTransition {
  if (!input.active || !input.pointer) {
    return resetTransition(session.selectedTile !== null);
  }

  const startedPinch = input.pinching && !session.wasPinching;
  const releasedPinch = !input.pinching && session.wasPinching;
  if (startedPinch) return startTransition(input.pointer, gridSize);
  if (releasedPinch) return dropTransition(session, input.pointer, gridSize);
  if (input.pinching && session.selectedTile !== null) {
    return {
      action: { type: "move", pointer: input.pointer, tileIndex: session.selectedTile },
      session: { ...session, wasPinching: true },
    };
  }

  return {
    action: { type: "none" },
    session: { selectedTile: null, wasPinching: input.pinching },
  };
}

function startTransition(
  pointer: NormalizedPoint,
  gridSize: number,
): HandDragTransition {
  const tileIndex = getTileIndex(pointer, gridSize);
  return {
    action: tileIndex === null
      ? { type: "none" }
      : { type: "start", pointer, tileIndex },
    session: { selectedTile: tileIndex, wasPinching: true },
  };
}

function dropTransition(
  session: HandDragSession,
  pointer: NormalizedPoint,
  gridSize: number,
): HandDragTransition {
  const action: HandDragAction = session.selectedTile === null
    ? { type: "none" }
    : {
        type: "drop",
        fromIndex: session.selectedTile,
        toIndex: getTileIndex(pointer, gridSize),
      };
  return { action, session: EMPTY_HAND_DRAG_SESSION };
}

function resetTransition(hadSelection: boolean): HandDragTransition {
  return {
    action: hadSelection ? { type: "cancel" } : { type: "none" },
    session: EMPTY_HAND_DRAG_SESSION,
  };
}
