// A resident uses a small, reusable sheet of actual raster poses. Build it only
// for an open habitat. The field guide never pays for hundreds of idle strips.
export const strideCells = 24;
export const turnCells = 13;
const tau = 2 * Math.PI;
const clamp = (n) => Math.max(0, Math.min(1, n));
function smooth(n) {
  const t = clamp(n);
  return t * t * (3 - 2 * t);
}
const cache = new Map();

export function anatomyFor(species, motion) {
  if (motion === "swim" || motion === "low-swim") {
    if (/squid|octopus|cuttlefish/i.test(species.name)) return "jet";
    if (/\bray\b|stingray|manta/i.test(species.name)) return "ray";
    if (/eel|moray|oarfish/i.test(species.name)) return "ribbon";
    return "fish";
  }
  if (motion === "bottom" && /slug|snail|cowrie/i.test(species.name))
    return "glide";
  return motion;
}

// The last cell looks straight at the viewer and can be used from either
// direction. A stroke is still in progress when a fish banks into its turn.
export function residentCell(pose, turns) {
  const yaw = turns ? Math.round((pose.turn || 0) * turnCells) : 0;
  return yaw
    ? strideCells + yaw - 1
    : Math.floor((pose.stride % 1) * strideCells);
}

function silhouette(pixels, w, h) {
  let left = w,
    top = h,
    right = 0,
    bottom = 0;
  for (let y = 0; y < h; y++) {
    let count = 0;
    for (let x = 0; x < w; x++) {
      if (pixels[(y * w + x) * 4 + 3] < 110) continue;
      left = Math.min(x, left);
      right = Math.max(x, right);
      count++;
    }
    if (count >= 3) {
      top = Math.min(y, top);
      bottom = y;
    }
  }
  if (right <= left || bottom <= top) return null;
  const rows = [];
  // Cross sections keep the nose seam inside the painted face while banking.
  for (let y = 0; y < h; y++) {
    let a = w,
      b = -1;
    for (let x = 0; x < w; x++)
      if (pixels[(y * w + x) * 4 + 3] > 95) {
        a = Math.min(a, x);
        b = x;
      }
    rows.push([a, b]);
  }
  return { left, top, width: right - left + 1, height: bottom - top + 1, rows };
}

// Coordinates are relative to the visible silhouette, excluding transparent
// padding. Each pair of feet alternates reach, lift, plant and push. The eyes
// stay rigid while the weight shifts over the supporting legs.
function samplePose(rig, x, y, phase, yaw, bounds, source, w, h) {
  const { left, top, width, height } = bounds;
  const u = (x - left) / width,
    v = (y - top) / height,
    lateral = 2 * u - 1;
  const beat = Math.sin(phase);
  let sx = x,
    sy = y;
  switch (rig) {
    case "hop":
    case "stalk":
    case "crawl":
    case "bottom": {
      const spider = rig === "hop";
      const mantis = rig === "stalk";
      const foot = smooth(
        (v - (spider ? 0.66 : mantis ? 0.62 : 0.77)) /
          (spider ? 0.29 : mantis ? 0.34 : 0.21),
      );
      const outer = smooth((Math.abs(lateral) - 0.36) * 4);
      const swing =
        phase +
        (spider ? Math.PI * outer : Math.PI * smooth((u - 0.28) * 4)) +
        (spider && u < 0.5 ? Math.PI : 0);
      const reach = spider ? 0.034 : mantis ? 0.049 : 0.027;
      const leg = foot * (spider ? smooth((Math.abs(lateral) - 0.16) * 5) : 1);
      sx -= width * (leg * reach * Math.cos(swing) + 0.008 * beat * (1 - foot));
      sy +=
        height *
        (leg * 0.079 * Math.max(0, Math.sin(swing)) +
          0.014 * (1 - foot) * Math.sin(2 * phase));
      if (mantis) {
        sx +=
          width *
          (smooth((0.31 - v) * 4) * 0.038 * beat +
            smooth((u - 0.69) * 4) * 0.037 * Math.cos(phase));
      }
      break;
    }
    case "flutter":
    case "dart": {
      // Fold from the wing roots, leaving legs and thorax at their true size.
      const butterfly = rig === "flutter";
      const flap = (1 - Math.cos(phase)) * 0.5;
      const root = butterfly ? 0.5 : 0.49;
      const wing =
        smooth((Math.abs(lateral) - 0.055) * 6) *
        (butterfly ? 1 : smooth((0.66 - v) * 7));
      sx += (u - root) * width * wing * flap * (butterfly ? 1.7 : 0.23);
      sy += height * wing * flap * (butterfly ? 0.1 : 0.17);
      break;
    }
    case "fish":
    case "ribbon":
    case "ray":
    case "paddle": {
      // The visible side rolls towards us. The two cheeks meet at the snout,
      // with the tail tucked behind the body before the opposite side appears.
      const bend = rig === "ribbon" ? 0.098 : 0.068;
      const t = yaw * yaw * (3 - 2 * yaw);
      if (t > 0 && (rig === "ribbon" || rig === "ray")) {
        sx = left + width * (0.5 + (u - 0.5) / (1 - 0.74 * t));
        sy += t * height * (u - 0.5) * 0.45;
      } else if (t > 0) {
        const [front, back] = bounds.rows[y];
        if (back <= front) return 0;
        // Project an elliptical slice and look up the visible surface on
        // the near side. This rolls the eye around the cheek without a seam.
        const axis = (back - front) / 2;
        const roundness = Math.sqrt(Math.max(0, 4 * v * (1 - v)));
        const radius = Math.min(axis * 0.62, width * 0.205) * roundness;
        const angle = (t * Math.PI) / 2;
        const along = axis * Math.cos(angle),
          across = radius * Math.sin(angle);
        const extent = Math.hypot(along, across);
        const midpoint = (back + front) / 2;
        const center = midpoint + (left + width * 0.5 - midpoint) * t;
        const q = (x - center) / extent;
        if (Math.abs(q) >= 1 || !extent) return 0;
        const roll = (q * along - Math.sqrt(1 - q * q) * across) / extent;
        sx = midpoint + roll * Math.max(0, axis - 4 * t);
      }
      const axis = (sx - left) / width;
      const tail = smooth(
        (axis - (rig === "ribbon" ? 0.04 : 0.43)) /
          (rig === "ribbon" ? 0.92 : 0.55),
      );
      const fin =
        smooth((v - 0.53) * 3) *
        smooth((0.68 - axis) * 5) *
        smooth((axis - 0.18) * 6);
      sx +=
        width * tail * (0.043 + 0.038 * Math.sin(phase - axis * 3)) * (1 - t);
      sy +=
        height *
        ((1 - t) * tail * bend * Math.sin(phase - axis * 4.5) +
          fin * (rig === "paddle" ? 0.082 : 0.027) * beat);
      if (rig === "ray")
        sy += height * 0.09 * Math.sin(phase - 2 * v) * Math.abs(lateral);
      break;
    }
    case "drift":
    case "jet": {
      const pulse = Math.cos(phase);
      sx +=
        width * lateral * 0.072 * pulse * (1 - v) +
        width * smooth((v - 0.45) * 2) * 0.053 * Math.sin(phase - v * 5);
      sy += height * (v - 0.5) * 0.09 * pulse;
      break;
    }
    case "hover":
      sx += width * 0.045 * smooth((v - 0.39) * 2) * Math.sin(phase - v * 3);
      sy += height * 0.033 * smooth((0.6 - v) * 3) * Math.cos(phase);
      break;
    default:
      sx +=
        width * (0.014 + 0.018 * (1 - v)) * Math.sin(phase + u * 4) * (1 - v);
      sy += height * 0.022 * Math.cos(phase + u * 5) * (1 - v);
  }
  const ix = Math.round(sx),
    iy = Math.round(sy);
  return ix >= 0 && ix < w && iy >= 0 && iy < h ? source[iy * w + ix] : 0;
}

// Rasterize once in native sprite resolution. Pixel sampling keeps transparent
// margins clean at turning points. A whole school shares these same cells.
export function buildResidentFrames(image, sheet, species, motion) {
  const key = [image.currentSrc || image.src, sheet.revision, motion].join(":");
  if (cache.has(key)) return cache.get(key);
  const w = sheet.width,
    h = sheet.height;
  if (
    !image.naturalWidth ||
    image.naturalWidth !== sheet.columns * w ||
    image.naturalHeight !== h
  )
    return null;
  const rig = anatomyFor(species, motion);
  const turns = ["fish", "ribbon", "paddle", "ray"].includes(rig);
  const cells = strideCells + (turns ? turnCells : 0);
  const sheetCanvas = document.createElement("canvas");
  sheetCanvas.width = w * 8;
  sheetCanvas.height = h * Math.ceil(cells / 8);
  const ctx = sheetCanvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return null;
  ctx.drawImage(image, 0, 0, w, h, 0, 0, w, h);
  const raw = ctx.getImageData(0, 0, w, h);
  const bounds = silhouette(raw.data, w, h);
  if (!bounds) return null;
  const source = new Uint32Array(raw.data.buffer);
  const frame = ctx.createImageData(w, h);
  const pixels = new Uint32Array(frame.data.buffer);
  const contacts = [];
  for (let i = 0; i < cells; i++) {
    const yaw = i < strideCells ? 0 : (i - strideCells + 1) / turnCells;
    const phase = i < strideCells ? (i * tau) / strideCells : Math.PI * yaw;
    let foot = 0;
    for (let y = 1; y < h - 1; y++) {
      let count = 0;
      for (let x = 1; x < w - 1; x++) {
        const offset = y * w + x;
        pixels[offset] = samplePose(
          rig,
          x,
          y,
          phase,
          yaw,
          bounds,
          source,
          w,
          h,
        );
        if (frame.data[offset * 4 + 3] >= 115) count++;
      }
      if (count >= 3) foot = y + 1;
    }
    if (!foot) return null;
    contacts.push((foot / h) * 100);
    ctx.putImageData(frame, (i % 8) * w, Math.floor(i / 8) * h);
  }
  const result = { sheetCanvas, contacts, turns, w, h, rig };
  if (cache.size >= 3) cache.delete(cache.keys().next().value);
  cache.set(key, result);
  return result;
}

export function drawResidentCell(canvas, atlas, pose) {
  const cell = residentCell(pose, atlas.turns);
  if (canvas.dataset.cell !== String(cell)) {
    const ctx = canvas.getContext("2d");
    const { w, h, sheetCanvas } = atlas;
    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(
      sheetCanvas,
      (cell % 8) * w,
      Math.floor(cell / 8) * h,
      w,
      h,
      0,
      0,
      w,
      h,
    );
    canvas.dataset.cell = cell;
  }
  return atlas.contacts[cell];
}
