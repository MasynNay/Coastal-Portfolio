// The walk/run atlases have a planted-foot origin. The head can move
// independently by several pixels, including during a single running stride.
// Find the continuous crown in a small region around the authored location.
// Ignore outlying raised arms, equipment and transparent interpolation edges.
export function locateHead(pixels, sheet, anchor, expected) {
  const fallback = { x: anchor, y: expected, measured: false };
  if (!sheet.pixelArt || !Number.isFinite(expected)) return fallback;
  const { cw, ch } = sheet;
  const scale = sheet.bodyHeight / 96;
  const visible = (x, y) =>
    x >= 0 && x < cw && y >= 0 && y < ch && pixels[(y * cw + x) * 4 + 3] >= 160;
  const center = Math.round(anchor);
  const radius = Math.round(12 * scale);
  const last = Math.min(ch - 1, Math.round(expected + 14 * scale));
  for (let y = Math.max(0, Math.round(expected - 10 * scale)); y <= last; y++) {
    let consecutive = 0;
    for (let x = center - radius; x <= center + radius; x++) {
      consecutive = visible(x, y) ? consecutive + 1 : 0;
      if (consecutive < 4 * scale) continue;
      const centers = [];
      for (const offset of [9, 13, 17]) {
        const row = y + Math.round(offset * scale);
        if (!visible(center, row)) continue;
        let left = center,
          right = center;
        while (left > center - 24 * scale && visible(left - 1, row)) left--;
        while (right < center + 24 * scale && visible(right + 1, row)) right++;
        if (right - left >= 18 * scale) centers.push((left + right + 1) / 2);
      }
      if (centers.length >= 2) {
        centers.sort((a, b) => a - b);
        const shift = centers[1] - anchor;
        return {
          x: Math.round(
            anchor + Math.min(8 * scale, Math.max(-8 * scale, shift)),
          ),
          y,
          measured: true,
        };
      }
      break;
    }
  }
  return fallback;
}

// Color ranges refer to the original illustrations, before any dye is applied.
// A cream sweater and ivory dress share warm tones with skin. Conversely, a
// black dress and a brown hairstyle can sit on the same horizontal scanline.
export function everydayCloth(owner, r, g, b, v, u, mounted) {
  if (v < 31 || v >= (mounted ? 74 : 88) || (mounted && v >= 60 && u > 18))
    return null;
  switch (owner) {
    case "masyn":
      if (g > r && g > b && v < 71 && (r < g * 0.7 || b < g * 0.82))
        return "top";
      if (v >= 54 && b > r && b >= g * 0.88 && b < 140) return "bottom";
      return null;
    case "mi-shell":
      if (v < 37 || v >= 75 || r < 90 || g < r * 0.77 || b < r * 0.64)
        return null;
      return v < 56 ? "top" : "bottom";
    case "ezra":
      if (v >= 37 && v < 69 && r > 110 && g >= r * 0.765 && b >= r * 0.53)
        return "top";
      if (v >= 55 && r < 100 && Math.abs(r - b) < 24) return "bottom";
      return null;
    case "fallyn":
      if (v < 36 || v >= 75 || r > 115 || r - b > Math.max(22, r * 0.33))
        return null;
      return v < 55 ? "top" : "bottom";
    case "fitzgerald":
      if (v >= 40 && v < 69 && r < 100 && Math.abs(r - b) < 21) return "top";
      if (
        v >= 63 &&
        (v >= 71 || u < 12) &&
        r < 242 &&
        r > g * 1.14 &&
        g > b * 1.25
      )
        return "bottom";
      return null;
    default:
      return null;
  }
}

export const isHair = (r, g, b, owner) =>
  owner === "mi-shell"
    ? Math.max(r, g, b) < 105 && Math.abs(r - b) < 42
    : r > g * 1.12 && g > b * 1.13 && r < 197;
export const isSkin = (r, g, b) =>
  r > 115 && r > g * 1.13 && g > b * 1.12 && r - b > 33;
