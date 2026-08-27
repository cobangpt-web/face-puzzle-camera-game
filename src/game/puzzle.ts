export const GRID_SIZE = 3;
export const TILE_COUNT = GRID_SIZE * GRID_SIZE;

export type TileOrder = readonly number[];

export function createSolvedOrder(): TileOrder {
  return Array.from({ length: TILE_COUNT }, (_, index) => index);
}

export function isSolved(order: TileOrder): boolean {
  return (
    order.length === TILE_COUNT &&
    order.every((sourceIndex, positionIndex) => sourceIndex === positionIndex)
  );
}

export function swapTiles(
  order: TileOrder,
  firstIndex: number,
  secondIndex: number,
): TileOrder {
  if (
    firstIndex === secondIndex ||
    !isValidTileIndex(firstIndex) ||
    !isValidTileIndex(secondIndex)
  ) {
    return order;
  }

  const nextOrder = [...order];
  const firstTile = nextOrder[firstIndex];
  const secondTile = nextOrder[secondIndex];

  if (firstTile === undefined || secondTile === undefined) {
    return order;
  }

  nextOrder[firstIndex] = secondTile;
  nextOrder[secondIndex] = firstTile;
  return nextOrder;
}

export function shuffleTiles(random: () => number = Math.random): TileOrder {
  const shuffled = [...createSolvedOrder()];

  for (let currentIndex = shuffled.length - 1; currentIndex > 0; currentIndex -= 1) {
    const swapIndex = Math.floor(random() * (currentIndex + 1));
    [shuffled[currentIndex], shuffled[swapIndex]] = [
      shuffled[swapIndex] ?? currentIndex,
      shuffled[currentIndex] ?? swapIndex,
    ];
  }

  return isSolved(shuffled) ? swapTiles(shuffled, 0, 1) : shuffled;
}

function isValidTileIndex(index: number): boolean {
  return Number.isInteger(index) && index >= 0 && index < TILE_COUNT;
}
