import { useEffect, useState } from "react";

import { GRID_SIZE, type TileOrder } from "../game/puzzle";

interface KeyboardControlsProps {
  active: boolean;
  onSwap: (firstIndex: number, secondIndex: number) => void;
  order: TileOrder;
}

export function KeyboardControls({ active, onSwap, order }: KeyboardControlsProps) {
  const [selectedTile, setSelectedTile] = useState<number | null>(null);

  useEffect(() => {
    setSelectedTile(null);
  }, [active, order]);

  const handleTileClick = (tileIndex: number) => {
    if (!active) return;
    if (selectedTile === null) {
      setSelectedTile(tileIndex);
      return;
    }

    if (selectedTile !== tileIndex) onSwap(selectedTile, tileIndex);
    setSelectedTile(null);
  };

  return (
    <div aria-label="키보드 퍼즐 조작" className="grid grid-cols-3 gap-2" role="group">
      {order.map((sourceIndex, positionIndex) => (
        <button
          key={sourceIndex}
          aria-label={`${positionIndex + 1}번 칸의 조각 ${sourceIndex + 1}${selectedTile === positionIndex ? ", 선택됨" : ""}`}
          aria-pressed={selectedTile === positionIndex}
          className="flex aspect-square min-h-11 items-center justify-center rounded-xl border border-border bg-surface text-sm font-black text-foreground transition hover:border-accent hover:text-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-40 aria-pressed:border-accent aria-pressed:bg-accent aria-pressed:text-accent-foreground"
          disabled={!active}
          onClick={() => handleTileClick(positionIndex)}
          type="button"
        >
          <span aria-hidden="true">{sourceIndex + 1}</span>
        </button>
      ))}
      <span className="sr-only">조각 하나를 선택한 뒤 이동할 칸을 선택하세요. {GRID_SIZE}행 {GRID_SIZE}열 퍼즐입니다.</span>
    </div>
  );
}
