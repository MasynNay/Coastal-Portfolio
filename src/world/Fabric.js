export const fabrics = {
  original: "Original fabric",
  knit: "Fisherman's knit",
  twill: "Denim twill",
  cord: "Corduroy",
  herringbone: "Herringbone",
  quilt: "Diamond quilting",
};

// Repeatable tiles in garment space. Negative coordinates wrap symmetrically.
// A thread value of zero keeps the original fabric's light and shadow.
const wrap = (x, n) => ((x % n) + n) % n;
export function threadLight(kind, x, y) {
  switch (kind) {
    case "knit": {
      const rib = wrap(x, 6);
      const loop = wrap(y - Math.abs(rib - 2), 4);
      if (rib === 5) return -0.22;
      return loop === 0 ? 0.24 : loop === 1 ? -0.16 : rib === 2 ? 0.09 : 0;
    }
    case "twill":
      return [0.16, 0.04, -0.11, -0.03][wrap(x - y, 4)];
    case "cord":
      return [-0.25, -0.04, 0.19, 0.08][wrap(x, 4)];
    case "herringbone": {
      const slant = wrap(x, 10) < 5 ? x : -x - 1;
      return [0.2, 0.12, -0.14, -0.06][wrap(y + slant, 4)];
    }
    case "quilt": {
      const a = wrap(x + y, 12),
        b = wrap(x - y, 12);
      if (!a || !b) return wrap(x, 3) === 0 ? 0.22 : -0.3;
      return a === 1 || b === 11 ? 0.16 : a === 11 || b === 1 ? -0.11 : 0.03;
    }
    default:
      return 0;
  }
}

const clamp = (n) => Math.min(255, Math.max(0, Math.round(n)));
export function dyePixel(pixels, i, base, finish, material, x, y, ink) {
  const brightness = Math.max(pixels[i], pixels[i + 1], pixels[i + 2]);
  if (ink) {
    const light = 0.84 + brightness / 1000;
    for (let c = 0; c < 3; c++) pixels[i + c] = clamp(ink[c] * light);
    return;
  }
  if (brightness < 25 || (!base && (!material || material === "original")))
    return;
  let value = 1;
  if (base) {
    // Dark seams remain dark, light fabrics retain contrast after dyeing.
    value = 0.42 + brightness * 0.0034;
    if (finish === "stripe" && wrap(y, 21) < 7) value *= 1.13;
    if (finish === "trim" && wrap(y, 12) < 2) value *= 1.11;
  }
  const thread = threadLight(material, x, y);
  for (let c = 0; c < 3; c++) {
    const color = (base ? base[c] : pixels[i + c]) * value;
    pixels[i + c] = clamp(color * (1 + thread) + Math.max(0, thread) * 31);
  }
}
