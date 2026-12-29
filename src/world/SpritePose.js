import { imageSource } from "./ImageSource";
import { useEffect, useState } from "react";
import { artwork as sheets } from "./art";
import { spriteFrame } from "./animation";
// UI previews use exactly the same shipped atlas and frame mapping as the walking game.
export default function SpritePose({
  asset = "masyn",
  direction = 0,
  playing = true,
  playbackRate = 1,
  scale = 3,
  frame = null,
  label = "Character sprite",
}) {
  const [clock, setClock] = useState({ asset, time: 0 });
  const time = clock.asset === asset ? clock.time : 0;
  const sheet =
    sheets[asset] ||
    sheets[asset.replace(/-(run|fish|surf|call|ride|land|emote)$/, "")] ||
    sheets.masyn;

  // Keep UI preview sizes stable when a source atlas gains detail.
  if (sheet.detailVersion) scale /= sheet.detailScale || 2;
  useEffect(() => {
    if (!playing) return;
    // Follow elapsed time at the sheet cadence. Background tabs suspend
    // naturally and a paused preview retains the exact frame on screen.
    let handle,
      last = performance.now(),
      carry = 0;
    const tick = (now) => {
      carry += Math.max(0, Math.min(90, now - last)) * playbackRate;
      last = now;
      const interval = sheet.frameMs || 90;
      if (carry >= interval) {
        const advance = Math.floor(carry / interval) * interval;
        carry -= advance;
        setClock((c) => ({
          asset,
          time: (c.asset === asset ? c.time : 0) + advance,
        }));
      }
      handle = requestAnimationFrame(tick);
    };
    handle = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(handle);
  }, [playing, asset, sheet.frameMs, playbackRate]);
  const pose = spriteFrame(
      sheet,
      direction,
      playing || time > 0 || frame !== null,
      time,
    ),
    column = frame ?? pose.column;
  const previewWidth = sheet.previewWidth || sheet.cw;
  const cell = pose.row * (sheet.columns || 4) + column;
  // Match the walking renderer's head alignment in dock/picker/workshop previews.
  // Other actions retain their full prop canvas rather than sliding a rod or mount.
  const align = ["walk", "run"].includes(sheet.action)
    ? (sheet.cw / 2 - (sheet.anchors?.[cell] ?? sheet.cw / 2)) * scale
    : 0;
  const baselineShift = sheet.footfallProfile
    ? (sheet.footY - (sheet.baselines?.[cell] ?? sheet.footY)) * scale
    : 0;
  // Clip to one atlas cell before applying the stance offset. Otherwise a
  // raised preview can reveal a few pixels from the row below it.
  const layer = {
    position: "absolute",
    top: baselineShift,
    left: align + ((previewWidth - sheet.cw) * scale) / 2,
    width: sheet.cw * scale,
    height: sheet.ch * scale,
    backgroundImage: `url(${imageSource(sheet)})`,
    backgroundRepeat: "no-repeat",
    backgroundSize: `${sheet.cw * (sheet.columns || 4) * scale}px ${sheet.ch * (sheet.rows || 8) * scale}px`,
    backgroundPosition: `${-column * sheet.cw * scale}px ${-pose.row * sheet.ch * scale}px`,
  };
  // Pixel-art previews use the same crisp policy as the walking renderer.
  // Only illustrated, non-pixel art needs the legacy edge-coverage layers.
  const layered = sheet.opaqueBody && !sheet.pixelArt;
  const rendering = sheet.pixelArt || !sheet.smooth ? "pixelated" : "auto";
  return (
    <span
      role="img"
      aria-label={label}
      className="sprite-pose"
      style={{
        display: "inline-block",
        width: previewWidth * scale,
        height: sheet.ch * scale,
        position: "relative",
        overflow: "hidden",
        transform: pose.flip ? "scaleX(-1)" : undefined,
      }}
    >
      {layered && (
        <span
          aria-hidden="true"
          style={{ ...layer, imageRendering: "pixelated" }}
        />
      )}
      <span
        aria-hidden="true"
        style={{ ...layer, imageRendering: rendering }}
      />
    </span>
  );
}
