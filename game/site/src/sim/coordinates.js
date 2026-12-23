export const FRONTIER_CELL_SIZE = 50;
export const FRONTIER_SAMPLES = 80;

export function cell(position) {
  if (!Number.isFinite(position)) throw new TypeError('cell position must be finite');
  const cellIndex = Math.floor(position / FRONTIER_CELL_SIZE);
  const offset = position - cellIndex * FRONTIER_CELL_SIZE;
  return { cell: cellIndex, offset };
}

export function worldCell(x, z) {
  return { cx: cell(x).cell, cz: cell(z).cell, ox: cell(x).offset, oz: cell(z).offset };
}
