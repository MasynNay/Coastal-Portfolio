import appearances from "./Appearances.json";

// Cut only verified transparent margins from each cell, at native resolution.
// A new asset revision always uses its original dimensions until remeasured.
// [revision, left, top, width, height]
const bounds = {
  "glide-launch": ["09f8f27413cb", 100, 176, 144, 122],
  "ability-glide": ["af934b005aa8", 30, 90, 248, 178],
  "glide-land": ["66b6e220f019", 100, 176, 144, 122],
};
const byAsset = new Map(appearances.map((a) => [a.asset, a.character]));
const bodies = [...byAsset.keys()].sort((a, b) => b.length - a.length);
export function bodyFor(id) {
  return bodies.find((base) => id === base || id.startsWith(base + "-"));
}
export function packedBounds(sheet) {
  const limits = bounds[sheet.id];
  return limits && limits[0] === sheet.revision ? limits.slice(1) : null;
}

// Keep a tiny, eight-facing idle strip per visited appearance. The main LRU
// can evict a walk atlas (hundreds of poses) without erasing its actor.
function copyCells(source, sheet, [left, top, cw, ch], idle = false) {
  const columns = idle ? 1 : sheet.columns;
  const canvas = document.createElement("canvas");
  canvas.width = cw * columns;
  canvas.height = ch * sheet.rows;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.imageSmoothingEnabled = false;
  const anchors = [],
    baselines = [];
  for (let row = 0; row < sheet.rows; row++) {
    for (let column = 0; column < columns; column++) {
      const x = idle ? sheet.idleFrame : column;
      const index = row * sheet.columns + x;
      ctx.drawImage(
        source,
        x * sheet.cw + left,
        row * sheet.ch + top,
        cw,
        ch,
        column * cw,
        row * ch,
        cw,
        ch,
      );
      anchors.push((sheet.anchors?.[index] ?? sheet.cw / 2) - left);
      baselines.push((sheet.baselines?.[index] ?? sheet.footY) - top);
    }
  }
  return {
    image: canvas,
    sheet: {
      ...sheet,
      cw,
      ch,
      columns,
      anchors,
      baselines,
      footY: sheet.footY - top,
      ...(idle
        ? {
            cycleFrames: 1,
            idleFrame: 0,
            revision: sheet.revision + "-standby",
            stridePhase: undefined,
          }
        : {}),
    },
  };
}

export function createActorArt(artwork) {
  const idle = new Map(),
    packed = new WeakMap();
  function prepare(source, sheet) {
    const clip = packedBounds(sheet);
    if (clip) {
      const compact = copyCells(source, sheet, clip);
      if (compact) {
        packed.set(compact.image, compact.sheet);
        return compact.image;
      }
    }
    if (
      byAsset.has(sheet.id) &&
      !idle.has(sheet.id) &&
      Number.isInteger(sheet.idleFrame)
    ) {
      const strip = copyCells(source, sheet, [0, 0, sheet.cw, sheet.ch], true);
      if (strip) idle.set(sheet.id, strip);
    }
    return source;
  }

  function resolve(id, image, base) {
    const original = image(id);
    if (original)
      return {
        id,
        image: original,
        sheet: packed.get(original) || artwork[id],
      };
    base = base || bodyFor(id);
    if (!base) return null;
    // Give a mounted angler the correct rider while the fishing pose loads.
    const candidates = [];
    if (id === base + "-fish-surf") candidates.push(base + "-surf");
    candidates.push(base);
    for (const key of candidates) {
      const sprite = key === id ? null : image(key);
      if (sprite)
        return {
          id: key,
          image: sprite,
          sheet: artwork[key],
          still: id !== base + "-run",
        };
      if (idle.has(key)) return { id: key, ...idle.get(key), still: true };
    }
    // During an instant wardrobe switch, use that person's idle frame
    // until their new clothes arrive. Never substitute a different person.
    const owner = byAsset.get(base);
    if (!owner || owner === base) return null;
    if (idle.has(owner)) return { id: owner, ...idle.get(owner), still: true };
    const fallback = image(owner);
    return fallback
      ? { id: owner, image: fallback, sheet: artwork[owner], still: true }
      : null;
  }
  return { prepare, resolve, clear: () => idle.clear() };
}
