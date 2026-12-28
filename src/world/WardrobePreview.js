import { useEffect, useRef, useState } from "react";
import { artwork, drawSprite } from "./art";
import { imageSource } from "./ImageSource";
import { activityAsset } from "./Wardrobe";
import {
  gaitTimeForSheet,
  walkCycleMs,
  runCycleMs,
  runningContactLift,
} from "./Gait";

// Preview the same poses, direction rows and contact timing used on the
// island. A turntable shows one complete cycle at each of the eight angles.
export function previewTiming(sheet, action, direction) {
  const still = action === "pose";
  const frames = still
    ? 1
    : sheet.sequence?.length || sheet.cycleFrames || sheet.columns;
  const duration = still
    ? 640
    : action === "walk"
      ? walkCycleMs
      : action === "run"
        ? runCycleMs
        : frames * sheet.frameMs;
  const turn = direction === -1;
  return {
    frames,
    count: frames * (turn ? 8 : 1),
    interval: duration / frames,
  };
}

export function previewPose(sheet, action, direction, step) {
  const { frames, interval } = previewTiming(sheet, action, direction);
  const phase = (step % frames) / frames;
  const gait = phase * walkCycleMs;
  const motion = action === "run" || action === "walk";
  return {
    view: direction === -1 ? Math.floor(step / frames) % 8 : direction,
    time: motion ? gaitTimeForSheet(sheet, gait) : (step % frames) * interval,
    lift: motion ? runningContactLift(sheet, true, gait, 1) : 0,
  };
}

export default function WardrobePreview({
  character,
  look,
  direction,
  action,
  zoom,
  thumbnail = false,
}) {
  const canvas = useRef(null);
  const slider = useRef(null);
  const position = useRef(0);
  const renderStep = useRef(null);
  const [loaded, setLoaded] = useState(null);
  const [paused, setPaused] = useState(
    () => !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches,
  );
  const [rate, setRate] = useState(1);
  const asset = activityAsset(character, look.base, action, artwork);
  const sheet = artwork[asset];
  const { count, interval } = previewTiming(sheet, action, direction);
  useEffect(() => {
    const image = new Image();
    image.onload = () => setLoaded({ asset, image });
    image.onerror = () => setLoaded({ asset, error: true });
    image.src = imageSource(sheet);
    return () => {
      image.onload = image.onerror = null;
    };
  }, [asset, sheet]);
  useEffect(() => {
    position.current = 0;
  }, [asset, action, direction]);
  useEffect(() => {
    const context = canvas.current?.getContext("2d");
    if (!context) return;
    if (loaded?.asset !== asset || !loaded.image) {
      if (loaded?.asset === asset) context.clearRect(0, 0, 280, 240);
      return;
    }
    const moving = action !== "pose";
    const height = zoom
      ? 460
      : thumbnail
        ? 186
        : action === "bike-mach"
          ? 144
          : 166;
    let previous = -1;
    function paint() {
      const step = Math.floor(position.current);
      if (step === previous) return;
      previous = step;
      if (slider.current) slider.current.value = String(step);
      const { view, time, lift } = previewPose(sheet, action, direction, step);
      context.clearRect(0, 0, 280, 240);
      if (!zoom && !thumbnail) {
        context.fillStyle = "#08262166";
        context.beginPath();
        context.ellipse(
          140,
          213,
          action === "bike-mach" ? 84 : 45,
          7,
          0,
          0,
          Math.PI * 2,
        );
        context.fill();
      }
      drawSprite(
        context,
        loaded.image,
        sheet,
        140,
        (zoom ? 320 : thumbnail ? 228 : 212) - lift * height,
        (height * sheet.ch) / sheet.bodyHeight,
        view,
        moving,
        time,
        undefined,
        1,
        look,
      );
    }
    renderStep.current = paint;
    paint();
    let id,
      last = performance.now();
    function animate(now) {
      // A suspended background tab resumes from the displayed pose.
      const delta = Math.max(0, Math.min(80, now - last));
      last = now;
      position.current = (position.current + (delta * rate) / interval) % count;
      paint();
      id = requestAnimationFrame(animate);
    }
    if (count > 1 && !paused && !thumbnail) id = requestAnimationFrame(animate);
    return () => {
      if (id !== undefined) cancelAnimationFrame(id);
      renderStep.current = null;
    };
  }, [
    asset,
    sheet,
    loaded,
    look,
    direction,
    action,
    zoom,
    thumbnail,
    paused,
    rate,
    count,
    interval,
  ]);
  const seek = (step) => {
    setPaused(true);
    position.current = step % count;
    renderStep.current?.();
  };
  if (thumbnail)
    return <canvas ref={canvas} width={280} height={240} aria-hidden="true" />;
  return (
    <>
      <div
        className={"wardrobe-stage" + (zoom ? " is-zoomed" : "")}
        aria-busy={loaded?.asset !== asset}
      >
        <canvas
          ref={canvas}
          width={280}
          height={240}
          role="img"
          aria-label="Live preview of the selected character's clothes"
        />
        {loaded?.asset === asset && loaded.error && (
          <span role="alert">Preview unavailable. Try another outfit.</span>
        )}
      </div>
      {count > 1 && (
        <div
          className="wardrobe-motion"
          role="group"
          aria-label="Animation controls"
        >
          <button onClick={() => setPaused(!paused)}>
            {paused ? "Play" : "Pause"}
          </button>
          <input
            type="range"
            aria-label="Animation frame"
            min="0"
            max={count - 1}
            defaultValue={0}
            ref={slider}
            onChange={(e) => seek(Number(e.target.value))}
          />
          <button
            aria-label="Next frame"
            title="Next frame"
            onClick={() => seek(Math.floor(position.current) + 1)}
          >
            ▸│
          </button>
          <button
            aria-label={"Playback speed " + rate + " times"}
            title="Change playback speed"
            onClick={() => setRate(rate === 1 ? 0.5 : rate === 0.5 ? 0.25 : 1)}
          >
            {rate}×
          </button>
        </div>
      )}
    </>
  );
}
