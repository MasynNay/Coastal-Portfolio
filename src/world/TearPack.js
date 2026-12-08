import { useEffect, useRef, useState } from "react";

// A partial drag only opens a partial seam. No tap-to-rip shortcut bypasses it.
// The same progress has keyboard control so a mouse/touch gesture is optional.
export function tearDistance(start, x, width, previous = 0) {
  const distance = previous + Math.max(0, x - start) / Math.max(1, width);
  return distance >= 0.97 ? 1 : distance;
}
export function PackArtwork({ pack }) {
  return (
    <div
      className="booster-art"
      style={{ "--pack-color": pack.color }}
      aria-hidden="true"
    >
      <span className="booster-crimp top" />
      <div className="booster-burst" />
      {pack.logo && (
        <img
          draggable={false}
          className="booster-set-logo"
          src={pack.logo}
          alt=""
          onError={(e) => {
            e.currentTarget.hidden = true;
          }}
        />
      )}
      {pack.mascot ? (
        <img
          draggable={false}
          className="pack-mascot"
          src={`https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${pack.mascot}.png`}
          alt=""
        />
      ) : (
        <span className="booster-emblem" aria-hidden="true" />
      )}
      <strong className="booster-set-name">
        {pack.logo ? "Trading Card Game" : pack.name}
      </strong>
      <small>5 POKÉMON CARDS</small>
      <span className="booster-crimp bottom" />
    </div>
  );
}
export default function TearPack({ pack, onRip, onReveal }) {
  const [progress, setProgress] = useState(0),
    start = useRef(null),
    done = useRef(false),
    seam = useRef(null),
    furthest = useRef(0),
    completion = useRef(null);
  useEffect(() => {
    seam.current?.focus();
    return () => window.clearTimeout(completion.current);
  }, []);
  function advance(value) {
    value = Math.max(furthest.current, value);
    furthest.current = value;
    setProgress(value);
    if (value >= 1 && !done.current) {
      done.current = true;
      if (onRip()) {
        const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)");
        completion.current = window.setTimeout(
          onReveal,
          reduced?.matches ? 0 : 260,
        );
      }
    }
  }
  const edge = progress * 100;
  // Both foil faces share a seam. The irregular part grows with the cut
  // while the closed part still shows the original, unbroken artwork.
  const tip = Math.max(0, edge - 4);
  const seamLine = `0 11%, ${tip * 0.25}% 10.5%, ${tip * 0.5}% 11.7%, ${tip * 0.75}% 10.6%, ${edge}% 11%`;
  return (
    <div className="tear-stage">
      <p className="tear-instruction">
        Pull the left notch across to tear the foil.
      </p>
      <div
        className="sealed-booster"
        data-open={progress === 1}
        style={{
          "--tear": `${edge}%`,
          "--pull": progress,
          "--pack-color": pack.color,
          "--wrapper-cut": `polygon(0 0, 0 100%, 100% 100%, 100% 0, ${edge}% 0, ${seamLine.split(", ").reverse().join(", ")}, 0 0)`,
          "--foil-cut": `polygon(0 0, ${edge}% 0, ${seamLine.split(", ").reverse().join(", ")})`,
        }}
      >
        <div className="tear-stack" aria-hidden="true" />
        <div className="tear-wrapper">
          <PackArtwork pack={pack} />
        </div>
        <div className="tear-flap" aria-hidden="true">
          <PackArtwork pack={pack} />
        </div>
        <div
          ref={seam}
          role="slider"
          tabIndex={0}
          aria-label={`Tear ${pack.name} pack seal`}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(progress * 100)}
          aria-valuetext={`${Math.round(progress * 100)} percent open`}
          className="pack-tear-seam"
          onKeyDown={(e) => {
            if (["ArrowRight", "ArrowUp", "End"].includes(e.key)) {
              e.preventDefault();
              advance(e.key === "End" ? 1 : Math.min(1, progress + 0.1));
            }
          }}
          onPointerDown={(e) => {
            if (e.button !== 0 || start.current || done.current) return;
            const rect = e.currentTarget.getBoundingClientRect();
            const tipX = rect.left + progress * rect.width;
            if (Math.abs(e.clientX - tipX) > 40) return;
            start.current = {
              x: e.clientX,
              width: rect.width,
              progress,
              id: e.pointerId,
            };
            e.currentTarget.setPointerCapture?.(e.pointerId);
          }}
          onPointerMove={(e) => {
            if (start.current && start.current.id === e.pointerId)
              advance(
                tearDistance(
                  start.current.x,
                  e.clientX,
                  start.current.width,
                  start.current.progress,
                ),
              );
          }}
          onPointerUp={(e) => {
            if (start.current?.id === e.pointerId) start.current = null;
          }}
          onLostPointerCapture={(e) => {
            if (start.current?.id === e.pointerId) start.current = null;
          }}
          onPointerCancel={() => {
            start.current = null;
          }}
        >
          <span className="tear-grip" aria-hidden="true">
            ›
          </span>
        </div>
      </div>
      <p className="tear-keyboard-help">
        Drag with a finger or mouse. On a keyboard, focus the seal and press
        Right to tear or End to open.
      </p>
    </div>
  );
}
