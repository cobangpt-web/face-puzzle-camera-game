export interface Size {
  width: number;
  height: number;
}

export interface CropRect extends Size {
  x: number;
  y: number;
}

export interface NormalizedPoint {
  x: number;
  y: number;
}

export function getCoverCrop(source: Size, target: Size): CropRect {
  const sourceRatio = source.width / source.height;
  const targetRatio = target.width / target.height;

  if (sourceRatio > targetRatio) {
    const width = source.height * targetRatio;
    return { x: (source.width - width) / 2, y: 0, width, height: source.height };
  }

  const height = source.width / targetRatio;
  return { x: 0, y: (source.height - height) / 2, width: source.width, height };
}

export function mapMirroredVideoPoint(
  point: NormalizedPoint,
  source: Size,
  crop: CropRect,
): NormalizedPoint {
  const mirroredVideoX = (1 - point.x) * source.width;
  const videoY = point.y * source.height;

  return {
    x: (mirroredVideoX - crop.x) / crop.width,
    y: (videoY - crop.y) / crop.height,
  };
}

export function getTileIndex(point: NormalizedPoint, gridSize: number): number | null {
  if (point.x < 0 || point.x >= 1 || point.y < 0 || point.y >= 1) {
    return null;
  }

  const column = Math.floor(point.x * gridSize);
  const row = Math.floor(point.y * gridSize);
  return row * gridSize + column;
}
