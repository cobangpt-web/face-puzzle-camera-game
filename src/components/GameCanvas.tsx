import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type RefObject,
} from "react";

import {
  getCoverCrop,
  getTileIndex,
  mapMirroredVideoPoint,
  type CropRect,
  type NormalizedPoint,
} from "../game/canvasMath";
import {
  advanceHandDrag,
  EMPTY_HAND_DRAG_SESSION,
  type HandDragAction,
  type HandDragSession,
} from "../game/handDrag";
import { GRID_SIZE, type TileOrder } from "../game/puzzle";
import type { HandFrame } from "../hooks/useHandTracking";

interface GameCanvasProps {
  active: boolean;
  handFrame: HandFrame | null;
  onSwap: (firstIndex: number, secondIndex: number) => void;
  order: TileOrder;
  videoRef: RefObject<HTMLVideoElement | null>;
}

interface DragState {
  input: "hand" | "pointer";
  pointer: NormalizedPoint;
  tileIndex: number;
}

interface CanvasPalette {
  accent: string;
  accentSoft: string;
  border: string;
  foreground: string;
  surface: string;
}

const CANVAS_WIDTH = 960;
const CANVAS_HEIGHT = 720;
const HAND_CONNECTIONS: readonly [number, number][] = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16],
  [13, 17], [17, 18], [18, 19], [19, 20], [0, 17],
];

export function GameCanvas({
  active,
  handFrame,
  onSwap,
  order,
  videoRef,
}: GameCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const activeRef = useRef(active);
  const dragRef = useRef<DragState | null>(null);
  const handFrameRef = useRef(handFrame);
  const handSessionRef = useRef<HandDragSession>(EMPTY_HAND_DRAG_SESSION);
  const orderRef = useRef(order);
  const [dragState, setDragState] = useState<DragState | null>(null);

  useEffect(() => { activeRef.current = active; }, [active]);
  useEffect(() => { dragRef.current = dragState; }, [dragState]);
  useEffect(() => { handFrameRef.current = handFrame; }, [handFrame]);
  useEffect(() => { orderRef.current = order; }, [order]);

  const finishDrag = useCallback((
    pointer: NormalizedPoint,
    input: DragState["input"],
  ) => {
    const currentDrag = dragRef.current;
    if (!currentDrag || currentDrag.input !== input) return;
    const destination = getTileIndex(pointer, GRID_SIZE);

    if (destination !== null && destination !== currentDrag.tileIndex) {
      onSwap(currentDrag.tileIndex, destination);
    }

    setDragState(null);
  }, [onSwap]);

  useEffect(() => {
    if (!active) {
      handSessionRef.current = EMPTY_HAND_DRAG_SESSION;
      setDragState(null);
    }
  }, [active]);

  useEffect(() => {
    if (dragRef.current?.input === "pointer") {
      handSessionRef.current = EMPTY_HAND_DRAG_SESSION;
      return;
    }
    const video = videoRef.current;
    const pointer = video && handFrame ? getHandPointer(handFrame, video) : null;
    const transition = advanceHandDrag(
      handSessionRef.current,
      { active, pinching: handFrame?.pinching ?? false, pointer },
      GRID_SIZE,
    );
    handSessionRef.current = transition.session;
    applyHandDragAction(transition.action, dragRef.current, onSwap, setDragState);
  }, [active, handFrame, onSwap, videoRef]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;

    let animationFrame = 0;
    const palette = readCanvasPalette(canvas);
    const render = () => {
      drawScene(context, videoRef.current, orderRef.current, activeRef.current, dragRef.current, handFrameRef.current, palette);
      animationFrame = requestAnimationFrame(render);
    };

    render();
    return () => cancelAnimationFrame(animationFrame);
  }, [videoRef]);

  const handlePointerDown = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    if (!active || dragRef.current?.input === "hand") return;
    const pointer = getCanvasPointer(event);
    const tileIndex = getTileIndex(pointer, GRID_SIZE);
    if (tileIndex === null) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    setDragState({ input: "pointer", pointer, tileIndex });
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    if (dragRef.current?.input !== "pointer") return;
    setDragState({ ...dragRef.current, pointer: getCanvasPointer(event) });
  };

  const handlePointerUp = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    if (dragRef.current?.input !== "pointer") return;
    finishDrag(getCanvasPointer(event), "pointer");
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  const handlePointerCancel = () => {
    if (dragRef.current?.input === "pointer") setDragState(null);
  };

  return (
    <canvas
      ref={canvasRef}
      aria-label="실시간 카메라 얼굴 퍼즐"
      className="aspect-[4/3] h-auto w-full touch-none rounded-[1.25rem] bg-surface shadow-2xl ring-1 ring-border"
      height={CANVAS_HEIGHT}
      onPointerCancel={handlePointerCancel}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      role="img"
      width={CANVAS_WIDTH}
    />
  );
}

function drawScene(
  context: CanvasRenderingContext2D,
  video: HTMLVideoElement | null,
  order: TileOrder,
  active: boolean,
  drag: DragState | null,
  handFrame: HandFrame | null,
  palette: CanvasPalette,
) {
  context.fillStyle = palette.surface;
  context.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  if (!video || video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) return;

  const crop = getCoverCrop(
    { width: video.videoWidth, height: video.videoHeight },
    { width: CANVAS_WIDTH, height: CANVAS_HEIGHT },
  );
  const visibleOrder = active ? order : order.map((_, index) => index);

  visibleOrder.forEach((sourceIndex, destinationIndex) => {
    if (active && drag?.tileIndex === destinationIndex) return;
    drawTile(context, video, crop, sourceIndex, destinationIndex, palette);
  });

  if (active && drag) {
    drawDraggedTile(context, video, crop, order, drag, palette);
  }
  if (handFrame) drawHand(context, video, crop, handFrame, palette);
}

function applyHandDragAction(
  action: HandDragAction,
  currentDrag: DragState | null,
  onSwap: (firstIndex: number, secondIndex: number) => void,
  setDragState: (state: DragState | null) => void,
) {
  if (action.type === "start" || action.type === "move") {
    setDragState({
      input: "hand",
      pointer: action.pointer,
      tileIndex: action.tileIndex,
    });
    return;
  }

  if (action.type === "drop") {
    if (action.toIndex !== null && action.toIndex !== action.fromIndex) {
      onSwap(action.fromIndex, action.toIndex);
    }
    setDragState(null);
    return;
  }

  if (action.type === "cancel" && currentDrag?.input === "hand") {
    setDragState(null);
  }
}

function drawTile(
  context: CanvasRenderingContext2D,
  video: HTMLVideoElement,
  crop: CropRect,
  sourceIndex: number,
  destinationIndex: number,
  palette: CanvasPalette,
) {
  const tileWidth = CANVAS_WIDTH / GRID_SIZE;
  const tileHeight = CANVAS_HEIGHT / GRID_SIZE;
  const sourceColumn = sourceIndex % GRID_SIZE;
  const sourceRow = Math.floor(sourceIndex / GRID_SIZE);
  const destinationColumn = destinationIndex % GRID_SIZE;
  const destinationRow = Math.floor(destinationIndex / GRID_SIZE);
  const sourceWidth = crop.width / GRID_SIZE;
  const sourceHeight = crop.height / GRID_SIZE;
  const sourceX = crop.x + (GRID_SIZE - 1 - sourceColumn) * sourceWidth;
  const sourceY = crop.y + sourceRow * sourceHeight;
  const destinationX = destinationColumn * tileWidth;
  const destinationY = destinationRow * tileHeight;

  context.save();
  context.translate(destinationX + tileWidth, destinationY);
  context.scale(-1, 1);
  context.drawImage(video, sourceX, sourceY, sourceWidth, sourceHeight, 0, 0, tileWidth, tileHeight);
  context.restore();

  context.strokeStyle = palette.border;
  context.lineWidth = 3;
  context.strokeRect(destinationX + 1.5, destinationY + 1.5, tileWidth - 3, tileHeight - 3);
}

function drawDraggedTile(
  context: CanvasRenderingContext2D,
  video: HTMLVideoElement,
  crop: CropRect,
  order: TileOrder,
  drag: DragState,
  palette: CanvasPalette,
) {
  const sourceIndex = order[drag.tileIndex];
  if (sourceIndex === undefined) return;
  const destination = getTileIndex(drag.pointer, GRID_SIZE) ?? drag.tileIndex;

  context.save();
  context.globalAlpha = 0.3;
  drawTile(context, video, crop, sourceIndex, drag.tileIndex, palette);
  context.restore();

  const tileWidth = CANVAS_WIDTH / GRID_SIZE;
  const tileHeight = CANVAS_HEIGHT / GRID_SIZE;
  const x = drag.pointer.x * CANVAS_WIDTH - tileWidth / 2;
  const y = drag.pointer.y * CANVAS_HEIGHT - tileHeight / 2;
  drawFloatingTile(context, video, crop, sourceIndex, x, y, palette);
  drawDestination(context, destination, palette);
}

function drawFloatingTile(
  context: CanvasRenderingContext2D,
  video: HTMLVideoElement,
  crop: CropRect,
  sourceIndex: number,
  x: number,
  y: number,
  palette: CanvasPalette,
) {
  const tileWidth = CANVAS_WIDTH / GRID_SIZE;
  const tileHeight = CANVAS_HEIGHT / GRID_SIZE;
  const sourceColumn = sourceIndex % GRID_SIZE;
  const sourceRow = Math.floor(sourceIndex / GRID_SIZE);
  const sourceWidth = crop.width / GRID_SIZE;
  const sourceHeight = crop.height / GRID_SIZE;
  const sourceX = crop.x + (GRID_SIZE - 1 - sourceColumn) * sourceWidth;
  const sourceY = crop.y + sourceRow * sourceHeight;

  context.save();
  context.shadowColor = palette.foreground;
  context.shadowBlur = 24;
  context.translate(x + tileWidth, y);
  context.scale(-1, 1);
  context.drawImage(video, sourceX, sourceY, sourceWidth, sourceHeight, 0, 0, tileWidth, tileHeight);
  context.restore();
  context.strokeStyle = palette.accent;
  context.lineWidth = 8;
  context.strokeRect(x + 4, y + 4, tileWidth - 8, tileHeight - 8);
}

function drawDestination(context: CanvasRenderingContext2D, tileIndex: number, palette: CanvasPalette) {
  const tileWidth = CANVAS_WIDTH / GRID_SIZE;
  const tileHeight = CANVAS_HEIGHT / GRID_SIZE;
  const x = (tileIndex % GRID_SIZE) * tileWidth;
  const y = Math.floor(tileIndex / GRID_SIZE) * tileHeight;
  context.fillStyle = palette.accentSoft;
  context.fillRect(x, y, tileWidth, tileHeight);
  context.strokeStyle = palette.accent;
  context.lineWidth = 8;
  context.strokeRect(x + 4, y + 4, tileWidth - 8, tileHeight - 8);
}

function drawHand(
  context: CanvasRenderingContext2D,
  video: HTMLVideoElement,
  crop: CropRect,
  frame: HandFrame,
  palette: CanvasPalette,
) {
  const points = frame.landmarks.map((point) => mapMirroredVideoPoint(
    point,
    { width: video.videoWidth, height: video.videoHeight },
    crop,
  ));
  context.strokeStyle = palette.accent;
  context.lineCap = "round";
  context.lineJoin = "round";
  context.lineWidth = 5;

  HAND_CONNECTIONS.forEach(([from, to]) => {
    const start = points[from];
    const end = points[to];
    if (!start || !end) return;
    context.beginPath();
    context.moveTo(start.x * CANVAS_WIDTH, start.y * CANVAS_HEIGHT);
    context.lineTo(end.x * CANVAS_WIDTH, end.y * CANVAS_HEIGHT);
    context.stroke();
  });

  points.forEach((point) => {
    context.beginPath();
    context.fillStyle = palette.accent;
    context.arc(point.x * CANVAS_WIDTH, point.y * CANVAS_HEIGHT, 7, 0, Math.PI * 2);
    context.fill();
  });

  const pointer = points[8];
  if (pointer) drawHandCursor(context, pointer, frame.pinching, palette);
}

function drawHandCursor(
  context: CanvasRenderingContext2D,
  point: NormalizedPoint,
  pinching: boolean,
  palette: CanvasPalette,
) {
  context.beginPath();
  context.strokeStyle = pinching ? palette.foreground : palette.accent;
  context.fillStyle = pinching ? palette.accent : palette.accentSoft;
  context.lineWidth = 6;
  context.arc(point.x * CANVAS_WIDTH, point.y * CANVAS_HEIGHT, pinching ? 24 : 18, 0, Math.PI * 2);
  context.fill();
  context.stroke();
}

function getHandPointer(frame: HandFrame, video: HTMLVideoElement): NormalizedPoint | null {
  const indexTip = frame.landmarks[8];
  if (!indexTip || !video.videoWidth || !video.videoHeight) return null;
  const crop = getCoverCrop(
    { width: video.videoWidth, height: video.videoHeight },
    { width: CANVAS_WIDTH, height: CANVAS_HEIGHT },
  );
  return mapMirroredVideoPoint(indexTip, { width: video.videoWidth, height: video.videoHeight }, crop);
}

function getCanvasPointer(event: ReactPointerEvent<HTMLCanvasElement>): NormalizedPoint {
  const rect = event.currentTarget.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) / rect.width,
    y: (event.clientY - rect.top) / rect.height,
  };
}

function readCanvasPalette(element: HTMLElement): CanvasPalette {
  const styles = getComputedStyle(element);
  return {
    accent: styles.getPropertyValue("--color-accent").trim(),
    accentSoft: styles.getPropertyValue("--color-accent-soft").trim(),
    border: styles.getPropertyValue("--color-border").trim(),
    foreground: styles.getPropertyValue("--color-foreground").trim(),
    surface: styles.getPropertyValue("--color-surface").trim(),
  };
}
