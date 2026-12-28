export const patchSize = 8;
export const blankPatch = "0".repeat(patchSize ** 2);
export const defaultInks = ["#fff5d1", "#ff896f", "#48d7c7"];
export const cleanColor = (value, fallback = null) =>
  typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value)
    ? value.toLowerCase()
    : fallback;

// Each digit is one stitch. Zero lets the original fabric show through.
// Both sides share three inks so a palette change updates both drawings.
export function cleanPatch(value) {
  const grid = (v) =>
    typeof v === "string" && /^[0-3]{64}$/.test(v) ? v : blankPatch;
  return {
    front: grid(value?.front),
    back: grid(value?.back),
    inks: defaultInks.map((color, i) => cleanColor(value?.inks?.[i], color)),
  };
}
export const hasPatch = (patch) =>
  !!patch && (patch.front !== blankPatch || patch.back !== blankPatch);

export const stamps = {
  Heart: [
    "00000000",
    "02200220",
    "21222222",
    "21222222",
    "02222220",
    "00222200",
    "00022000",
    "00000000",
  ],
  Anchor: [
    "00011000",
    "00100100",
    "00011000",
    "01111110",
    "00011000",
    "30011003",
    "03311330",
    "00033000",
  ],
  Fish: [
    "00000000",
    "00033000",
    "00333302",
    "03133322",
    "03333322",
    "00333302",
    "00033000",
    "00000000",
  ],
  Bolt: [
    "00001110",
    "00011100",
    "00111000",
    "01111110",
    "00011100",
    "00111000",
    "00110000",
    "01100000",
  ],
};

// Interpolate skipped cells on fast mouse or touch drags.
export function drawStitches(grid, from, to, ink, mirror) {
  const cells = grid.split("");
  const x = from % patchSize,
    y = Math.floor(from / patchSize);
  const dx = (to % patchSize) - x,
    dy = Math.floor(to / patchSize) - y;
  const steps = Math.max(1, Math.abs(dx), Math.abs(dy));
  for (let n = 0; n <= steps; n++) {
    const col = Math.round(x + (dx * n) / steps);
    const row = Math.round(y + (dy * n) / steps) * patchSize;
    cells[row + col] = ink;
    if (mirror) cells[row + patchSize - 1 - col] = ink;
  }
  return cells.join("");
}

// Only connected stitches of the starting color are filled. A diagonal
// contact is a boundary, so the bucket cannot leak across a corner.
export function fillStitches(grid, start, ink, mirror) {
  const cells = grid.split("");
  function fill(index) {
    const source = cells[index];
    if (source === ink) return;
    const pending = [index];
    while (pending.length) {
      const i = pending.pop();
      if (cells[i] !== source) continue;
      cells[i] = ink;
      if (i % patchSize) pending.push(i - 1);
      if (i % patchSize !== patchSize - 1) pending.push(i + 1);
      if (i >= patchSize) pending.push(i - patchSize);
      if (i + patchSize < cells.length) pending.push(i + patchSize);
    }
  }
  fill(start);
  if (mirror) fill(start + patchSize - 1 - 2 * (start % patchSize));
  return cells.join("");
}

export function transformStitches(grid, rotate) {
  return grid
    .split("")
    .map((_, i) => {
      const x = i % patchSize,
        y = Math.floor(i / patchSize);
      return grid[
        rotate
          ? (patchSize - 1 - x) * patchSize + y
          : y * patchSize + patchSize - 1 - x
      ];
    })
    .join("");
}
