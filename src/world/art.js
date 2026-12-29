import coastArt from "./CoastArt.json";
import gameArt from "./GameArt.json";
import beachArt from "./BeachArt.json";
import { imageSource } from "./ImageSource";
import manifest from "./spriteManifest.json";
import spriteSheets from "./SpriteSheets.json";
import runPhases from "./RunPhases.json";
import gaitContacts from "./GaitContacts.json";
import climbArt from "./ClimbArt.json";
import places from "./PlaceArt.json";
import terrain from "./TerrainArt.json";
import { spriteFrame } from "./animation";
import { settledBaselines } from "./Gait";
import { styledSpriteFrame } from "./WardrobePainter";
const rawArtwork = {
  ...gameArt,
  "totoro-grove": {
    src: "/world/places/totoro-grove.svg",
    width: 576,
    height: 864,
    revision: "grove-dance-2",
  },
  "no-face": {
    src: "/world/places/no-face.svg",
    width: 56,
    height: 82,
    smooth: true,
  },
  ...beachArt,
  ...coastArt,
  ...manifest,
  ...spriteSheets,
  ...climbArt,
  ...places,
  ...terrain.props,
  ...(terrain.ground
    ? {
        "garden-tiles": terrain.ground,
      }
    : {}),
  ...(terrain.tiles
    ? {
        "terrain-tiles": terrain.tiles,
      }
    : {}),
  link: spriteSheets.link,
};
export const artwork = Object.fromEntries(
  Object.entries(rawArtwork).map(([id, sheet]) => [
    id,
    {
      ...sheet,
      id,
      ...(runPhases[id] ? { stridePhase: runPhases[id] } : {}),
      ...(gaitContacts[id] && gaitContacts[id].revision === sheet.revision
        ? {
            baselines: settledBaselines(sheet, gaitContacts[id].baselines),
            footfallProfile: true,
          }
        : {}),
    },
  ]),
);
// Keep the artwork used by the current scene, plus recently used images when
// there is room. Costume changes must not accumulate unused decoded atlases.
export function createArtCache({ maxBytes = 192 * 1024 * 1024, prepare } = {}) {
  const images = new Map(),
    pending = new Map(),
    active = new Set();
  let usedBytes = 0,
    generation = 0,
    drawing = false;
  function get(key) {
    const item = images.get(key);
    if (!item) return undefined;
    images.delete(key);
    images.set(key, item);
    return item.image;
  }
  function trim(keep) {
    if (usedBytes <= maxBytes) return;
    // Evict unused art first, even if the active scene alone exceeds the budget.
    // Evicting an active image would make it vanish and queue another decode.
    for (const [key, item] of images) {
      if (images.size <= 1 || usedBytes <= maxBytes) break;
      if (key === keep || active.has(key)) continue;
      usedBytes -= item.bytes;
      images.delete(key);
    }
  }
  function retain(key, image, data) {
    const width =
      image.naturalWidth ||
      image.width ||
      data.cw * (data.columns || 1) ||
      data.width ||
      1;
    const height =
      image.naturalHeight ||
      image.height ||
      data.ch * (data.rows || 1) ||
      data.height ||
      1;
    const bytes = width * height * 4;
    images.set(key, { image, bytes });
    usedBytes += bytes;
    trim(key);
  }
  return {
    beginFrame() {
      active.clear();
      drawing = true;
    },
    endFrame() {
      drawing = false;
      trim();
    },
    get(id) {
      const data = artwork[id];
      if (!data) return undefined;
      const key = imageSource(data);
      // Include pending textures. They may finish decoding between draws.
      if (drawing) active.add(key);
      return get(key);
    },
    async load(id) {
      const data = artwork[id];
      const key = data && imageSource(data);
      if (images.has(key)) return get(key);
      if (pending.has(key)) return pending.get(key);
      if (!data) throw new Error(`Missing world artwork: ${id}`);
      const started = generation;
      const promise = new Promise((resolve, reject) => {
        const image = new Image();
        image.onload = async () => {
          try {
            await image.decode();
          } catch {
            /* onload is sufficient in older browsers. */
          }
          if (generation !== started) {
            resolve(image);
            return;
          }
          let ready = image;
          if (prepare) {
            try {
              ready = prepare(image, data);
            } catch {
              /* The original texture still works without an offscreen canvas. */
            }
          }
          retain(key, ready, data);
          resolve(ready);
        };
        image.onerror = () => reject(new Error(`Could not load ${data.src}`));
        image.src = imageSource(data);
      });
      pending.set(key, promise);
      try {
        return await promise;
      } finally {
        // Resolved promises otherwise retain their decoded image forever,
        // defeating eviction. Do not delete a newer request after clear().
        if (pending.get(key) === promise) pending.delete(key);
      }
    },
    clear() {
      generation++;
      images.clear();
      pending.clear();
      active.clear();
      drawing = false;
      usedBytes = 0;
    },
  };
}
export function drawSprite(
  ctx,
  image,
  sheet,
  x,
  y,
  height,
  direction,
  moving,
  time,
  motion,
  pixelRatio = 1,
  customLook = null,
) {
  let frame = spriteFrame(sheet, direction, moving, time);
  if (customLook) {
    const styled = styledSpriteFrame(
      image,
      sheet,
      frame,
      customLook,
      direction,
    );
    if (styled) {
      image = styled.image;
      sheet = styled.sheet;
      frame = sheet.fixedFrame;
    }
  }
  const width = Math.round(
    (height * (sheet.cw || sheet.width)) / (sheet.ch || sheet.height),
  );
  const originY =
    sheet.baselines?.[frame.row * (sheet.columns || 4) + frame.column] ??
    sheet.footY;
  const baseline = originY ? originY / sheet.ch : 1;
  ctx.save();
  // Pixel-art atlases must never blend neighboring texels, even when an old
  // manifest also carries a smooth flag. This policy is shared by the world,
  // riding/flying poses and minigame characters. Illustrated art keeps its
  // existing filtering; fades and rotations retain their normal opacity.
  const crisp = !!sheet.pixelArt;
  if (crisp) ctx.imageSmoothingEnabled = false;
  const snap = crisp
    ? (value) => Math.round(value * pixelRatio) / pixelRatio
    : (value) => value;
  ctx.translate(snap(x), snap(y));
  if (motion?.rotate) {
    const pivot = motion.pivot
      ? (height * motion.pivot * sheet.bodyHeight) / sheet.ch
      : 0;
    if (pivot) ctx.translate(0, -pivot);
    ctx.rotate(motion.rotate);
    if (pivot) ctx.translate(0, pivot);
  }
  if (motion?.scaleX || motion?.scaleY)
    ctx.scale(motion.scaleX ?? 1, motion.scaleY ?? 1);
  const anchor =
    sheet.anchors?.[frame.row * (sheet.columns || 4) + frame.column] ??
    sheet.cw / 2;
  const left = sheet.bodyOnly ? Math.max(0, anchor - 13) : 0;
  const right = sheet.bodyOnly ? Math.min(sheet.cw, anchor + 13) : sheet.cw;
  if (frame.flip) ctx.scale(-1, 1);
  const region = sheet.cw
    ? [
        frame.column * sheet.cw + left,
        frame.row * sheet.ch,
        right - left,
        sheet.ch,
        snap((-(anchor - left) * width) / sheet.cw),
        snap(-height * baseline),
        snap(((right - left) * width) / sheet.cw),
        snap(height),
      ]
    : [snap(-width / 2), snap(-height), snap(width), snap(height)];
  // For illustrated, non-pixel art, downscaling a thin opaque outline with
  // smoothing introduces translucent
  // edge pixels. A crisp pass of this SAME frame supplies solid coverage,
  // then the normal smooth pass preserves facial/cloth detail. No extra image
  // is allocated or cached. Explicit effect fades keep their original opacity.
  if (sheet.opaqueBody && ctx.globalAlpha === 1 && ctx.imageSmoothingEnabled) {
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(image, ...region);
    ctx.imageSmoothingEnabled = true;
  }
  ctx.drawImage(image, ...region);
  ctx.restore();
}
