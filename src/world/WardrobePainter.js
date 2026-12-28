import { dyePixel } from "./Fabric";
import { locateHead, everydayCloth, isHair, isSkin } from "./GarmentFit";
import { paintAccessories } from "./WardrobeAccessories";
import { hasPatch } from "./ClothingPatch";
import {
  tops,
  bottoms,
  hairColors,
  topStyles,
  bottomStyles,
  wardrobeOwner,
} from "./CustomWardrobe";

// The original illustrated poses remain untouched. A bounded frame cache
// recolors only opaque garment/hair pixels and paints small costume details
// on the same atlas cell, preserving frame alignment and the actual body.
const frames = new Map();
const maxFrames = 128;
const rgb = (hex) =>
  hex && [1, 3, 5].map((n) => parseInt(hex.slice(n, n + 2), 16));
// Sample all clothing details inside the same pixel mask as the dyes.
// This keeps stripes and seams on moving limbs, and never changes alpha.
const motifPixels = {
  wave: [
    "00000000",
    "00000000",
    "01100000",
    "10010001",
    "00001110",
    "00000000",
    "00000000",
    "00000000",
  ],
  moon: [
    "00111000",
    "01100000",
    "11100000",
    "11100000",
    "11100001",
    "01111110",
    "00111100",
    "00000000",
  ],
  star: [
    "00011000",
    "00011000",
    "00111100",
    "11111111",
    "11111111",
    "00111100",
    "00011000",
    "00011000",
  ],
  leaf: [
    "00001111",
    "00111101",
    "01111011",
    "01110111",
    "11101110",
    "11011110",
    "10111000",
    "11000000",
  ],
};
function fabric(look, direction, flip, shirtEnd, fit) {
  const rear = [3, 4, 5].includes(direction);
  const profile = direction === 2 || direction === 6;
  const straight = direction === 0 || direction === 4;
  const side = (direction < 4 ? 1 : -1) * (flip ? -1 : 1);
  const offset = straight ? 0 : side * (rear ? -5 : profile ? 8 : 5);
  const accent = rgb(look.accentColor || "#c7a14f");
  const patch = look.patch?.[rear ? "back" : "front"];
  const inks = look.patch?.inks.map(rgb);
  const motif = !rear && motifPixels[look.motif];
  // Keep all eight rows between the collar and waist. The drawing on a
  // shorter bodice needs a smaller footprint than the one on a hoodie.
  const height = fit?.size ?? 16;
  const width = straight ? height : height * 0.75;
  const patchTop = Math.min(
    fit?.start ?? 47,
    Math.ceil(shirtEnd * 96) - height,
  );
  return (x, v, top, brightness) => {
    const dx = x - offset,
      u = Math.abs(dx);
    if (
      !profile &&
      top &&
      dx >= -width / 2 &&
      dx < width / 2 &&
      v >= patchTop &&
      v < patchTop + height
    ) {
      const row = Math.floor(((v - patchTop) * 8) / height);
      const col = Math.floor(((dx + width / 2) * 8) / width);
      const column = flip ? 7 - col : col;
      const ink = patch?.[row * 8 + column];
      // Stitches cover internal seams, while the dyes keep the original line art.
      if (ink && ink !== "0") return inks[Number(ink) - 1];
      if (motif && motif[row][column] === "1") return accent;
    }
    if (brightness < 25) return null;
    if (!top) {
      switch (look.bottomStyle) {
        case "trousers":
          return u >= 10 && u <= 11 && v < 86 && accent;
        case "shorts":
          return v >= 70 && v < 73 && accent;
        case "skirt":
          return (v === 69 || v === 72) && accent;
        case "utility":
          return (
            v >= 64 &&
            v <= 71 &&
            u >= 6 &&
            u <= 13 &&
            (v <= 65 || v === 71 || u === 6 || u === 13) &&
            accent
          );
        default:
          return null;
      }
    }
    if (
      look.sleeves === "long" &&
      u >= 13 &&
      (v === 55 || v === 56 || u === 16)
    )
      return accent;
    if (look.sleeves === "rolled" && u >= 12 && v >= 45 && v <= 47)
      return accent;
    if (look.collar === "high" && u <= 10 && v >= 41 && v <= 44) return accent;
    if (look.collar === "vNeck" && !rear && u <= 9 && Math.abs(u + v - 49) <= 1)
      return accent;
    if (
      look.topStyle === "hoodie" &&
      u <= 10 &&
      Math.abs(v - 46 + u * u * 0.06) < 1.2
    )
      return accent;
    if (
      look.topStyle === "jacket" &&
      !rear &&
      !profile &&
      (dx === 0 || (u <= 2 && v % 8 < 2))
    )
      return accent;
    if (look.topStyle === "tunic" && v >= 58) return accent;
    if (look.topStyle === "cropped" && v >= 54 && v <= 56) return accent;
    if (look.pattern === "pinstripe" && u % 5 === 0) return accent;
    if (
      look.pattern === "argyle" &&
      (Math.abs((u % 12) - 6) + Math.abs((v % 16) - 8) * 0.75 < 4 ||
        (u + v) % 12 === 0)
    )
      return accent;
    if (
      look.pattern === "tide" &&
      (v + [0, 1, 2, 2, 1, 0, -1, -2, -2, -1][u % 10]) % 9 < 2
    )
      return accent;
    if (look.pattern === "stripe" && v % 7 < 2) return accent;
    if (
      look.pattern === "checker" &&
      (Math.floor(dx / 5) + Math.floor(v / 5)) % 2 === 0
    )
      return accent;
    if (
      look.pattern === "plaid" &&
      (v % 10 < 2 || u % 10 < 2 || (u % 10 === 5 && v % 2))
    )
      return accent;
    if (look.pattern === "chevron" && (v + Math.abs((u % 12) - 6)) % 10 < 2)
      return accent;
    if (
      look.pattern === "dots" &&
      Math.hypot(((u + (Math.floor(v / 7) % 2) * 4) % 8) - 4, (v % 7) - 3) < 1.6
    )
      return accent;
    if (look.pattern === "twoTone" && v >= 51) return accent;
    return null;
  };
}

export function styledSpriteFrame(image, sheet, frame, look, direction = 0) {
  if (!look?.enabled || !sheet.cw || !sheet.ch || !sheet.bodyHeight)
    return null;
  const untouched =
    look.top === "original" &&
    look.bottom === "original" &&
    look.hat === "original" &&
    look.accessory === "none" &&
    look.hair === "original" &&
    look.hairColor === "original" &&
    (!look.topStyle || look.topStyle === "classic") &&
    (!look.bottomStyle || look.bottomStyle === "original") &&
    (!look.pattern || look.pattern === "solid") &&
    (!look.sleeves || look.sleeves === "short") &&
    (!look.collar || look.collar === "round") &&
    (!look.motif || look.motif === "none") &&
    (!look.topFabric || look.topFabric === "original") &&
    (!look.bottomFabric || look.bottomFabric === "original") &&
    !hasPatch(look.patch) &&
    !look.customTopColor &&
    !look.customBottomColor;
  if (untouched) return null;
  const owner = wardrobeOwner(sheet.id);
  if (!owner) return null;
  const key = [
    sheet.id,
    sheet.revision,
    frame.row,
    frame.column,
    frame.flip,
    direction,
    JSON.stringify(look),
  ].join("|");
  if (frames.has(key)) {
    const cached = frames.get(key);
    frames.delete(key);
    frames.set(key, cached);
    return cached;
  }
  const index = frame.row * sheet.columns + frame.column;
  const canvas = document.createElement("canvas");
  canvas.width = sheet.cw;
  canvas.height = sheet.ch;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return null;
  try {
    ctx.drawImage(
      image,
      frame.column * sheet.cw,
      frame.row * sheet.ch,
      sheet.cw,
      sheet.ch,
      0,
      0,
      sheet.cw,
      sheet.ch,
    );
    const data = ctx.getImageData(0, 0, sheet.cw, sheet.ch),
      pixels = data.data;
    const body = sheet.bodyHeight,
      anchor = sheet.anchors?.[index] ?? sheet.cw / 2;
    const baseline = sheet.baselines?.[index] ?? sheet.footY;
    const expected =
      sheet.headTops?.[index] ?? sheet.labelTop ?? baseline - body;
    const head = locateHead(pixels, sheet, anchor, expected);
    const headTop = head.y;
    const torso = Math.round(anchor + (head.x - anchor) * 0.55);
    const everyday =
      head.measured && (sheet.id === owner || sheet.id.startsWith(owner + "-"));
    const mounted =
      [
        "surf",
        "bike",
        "fish-surf",
        "ride",
        "water-ride",
        "wake-ride",
        "board-ride",
      ].includes(sheet.action) || sheet.id.endsWith("-fish-surf");
    const dress = ["mi-shell", "fallyn"].includes(owner);
    const rear = [3, 4, 5].includes(direction);
    const longHair = dress || owner === "ezra";
    const shirtEnd =
      look.topStyle === "tunic"
        ? 0.68
        : look.topStyle === "cropped"
          ? 0.595
          : dress
            ? 0.61
            : 0.65;
    const patchFit =
      everyday && dress
        ? { size: 12, start: 43 }
        : everyday && (sheet.action === "run" || mounted || owner === "ezra")
          ? { size: 14, start: owner === "fitzgerald" ? 48 : 45 }
          : null;
    const detail = fabric(look, direction, frame.flip, shirtEnd, patchFit);
    const scale = 96 / body;
    const topFinish =
      look.topStyle === "classic"
        ? tops[look.top]?.detail
        : topStyles[look.topStyle]?.detail;
    const bottomFinish =
      look.bottomStyle === "original"
        ? bottoms[look.bottom]?.detail
        : bottomStyles[look.bottomStyle]?.detail;
    const topColor = rgb(look.customTopColor || tops[look.top]?.color),
      bottomColor = rgb(look.customBottomColor || bottoms[look.bottom]?.color);
    const hairColor = rgb(hairColors[look.hairColor]?.color);
    for (
      let y = Math.max(0, Math.floor(headTop - body * 0.06));
      y < Math.min(sheet.ch, headTop + body * (mounted ? 0.77 : 1.02));
      y++
    ) {
      for (
        let x = Math.max(0, Math.floor(anchor - body * 0.34));
        x < Math.min(sheet.cw, anchor + body * 0.34);
        x++
      ) {
        const i = (y * sheet.cw + x) * 4;
        if (pixels[i + 3] < 160) continue;
        const r = pixels[i],
          g = pixels[i + 1],
          b = pixels[i + 2],
          rel = (y - headTop) / body;
        const u = Math.round((x - torso) * scale),
          v = Math.round((y - headTop) * scale);
        const side = Math.abs(u);
        let layer = everyday
          ? everydayCloth(owner, r, g, b, v, side, mounted)
          : null;
        if (
          everyday &&
          owner === "masyn" &&
          sheet.action === "climb" &&
          v < 31 &&
          side >= 11 &&
          g > r * 1.2 &&
          g > b
        )
          layer = "top";
        const hair =
          !layer &&
          (v < 32 || (longHair && v < 66 && (rear || side > 12))) &&
          isHair(r, g, b, owner) &&
          (v < 18 ||
            rear ||
            !isSkin(r, g, b) ||
            (longHair && side > 13 && r < 158));
        if (hair) {
          if (hairColor)
            dyePixel(pixels, i, hairColor, "plain", "original", u, v);
          continue;
        }
        if (!everyday) {
          if (
            rel < 0.37 ||
            rel >= (dress ? 0.77 : mounted ? 0.76 : 0.93) ||
            isSkin(r, g, b)
          )
            continue;
          layer = rel < shirtEnd ? "top" : "bottom";
        }
        if (!layer) continue;
        const top = layer === "top";
        const ink = detail(u, v, top, Math.max(r, g, b));
        dyePixel(
          pixels,
          i,
          top ? topColor : bottomColor,
          top ? topFinish : bottomFinish,
          top ? look.topFabric : look.bottomFabric,
          frame.flip ? -u : u,
          v,
          ink,
        );
      }
    }
    paintAccessories(pixels, sheet, look, head, torso, frame, direction, owner);
    ctx.putImageData(data, 0, 0);
    const styled = {
      image: canvas,
      sheet: {
        ...sheet,
        columns: 1,
        rows: 1,
        cycleFrames: 1,
        idleFrame: 0,
        anchors: [anchor],
        baselines: [baseline],
        fixedFrame: { row: 0, column: 0, flip: frame.flip },
      },
    };
    frames.set(key, styled);
    if (frames.size > maxFrames) frames.delete(frames.keys().next().value);
    return styled;
  } catch {
    return null;
  }
}
