import { memo, useEffect, useRef, useState } from "react";
import { packs } from "./CardCatalog";

// A partial drag only opens a partial seam. No tap-to-rip shortcut bypasses it.
// The same progress has keyboard control so a mouse/touch gesture is optional.
export function tearDistance(start, x, width, previous = 0) {
  const distance = previous + Math.max(0, x - start) / Math.max(1, width);
  return distance >= 0.97 ? 1 : distance;
}
// Small, deterministic screen prints. Everything on the foil is local, so the
// machine, bag and the two halves of the wrapper always match.
const inks = [
  ["#073754", "#0c8293", "#53d9cb", "#ffbd60"],
  ["#301945", "#a53960", "#ff8972", "#ffe6a0"],
  ["#183359", "#4c66ac", "#a0c6e6", "#ffe0a8"],
  ["#122e37", "#168476", "#9acf77", "#ffe895"],
  ["#391d32", "#bc5241", "#f6ad67", "#ffedb6"],
  ["#202552", "#5942a7", "#db96ea", "#9cf8ec"],
];
export const PackArtwork = memo(function PackArtwork({ pack }) {
  const index = Math.max(0, packs.indexOf(pack));
  const [ink, mid, sea, sun] = inks[index % inks.length];
  const scene = (index + Math.floor(index / 6)) % 3;
  return (
    <div
      className="booster-art"
      style={{ "--ink": ink, "--mid": mid, "--sea": sea, "--sun": sun }}
      aria-hidden="true"
    >
      <span className="booster-crimp top" />
      <svg viewBox="0 0 200 220" aria-hidden="true">
        <path fill={mid} d="M0 0h200v220H0z" />
        <path
          stroke={sea}
          strokeWidth="1"
          opacity=".42"
          d="M0 42h52m97 0h51M0 49h66m84 0h50M0 57h200M0 64h200M0 71h200M0 78h200M0 85h200M0 92h200M0 99h200M0 106h200"
        />
        <circle cx={scene === 1 ? 70 : 124} cy="97" r="53" fill={sun} />
        <path
          d="M0 114L24 95 39 100 67 77 111 108 153 85 200 110V176H0Z"
          fill={ink}
          opacity=".48"
        />
        <path d="M0 132v-23l25 9 43-9 56 16 51-23 25 6v31z" fill={mid} />
        <path fill={sea} d="M0 127H200V220H0Z" />
        <path
          stroke={sun}
          strokeWidth="3"
          d="M58 132h84m-96 6h38m4 0h19m9 0h32m-76 6h64m-80 6h26m6 0h24m-35 6h39"
        />
        {scene === 0 ? (
          <g>
            <path
              fill={ink}
              d="M0 102l36 33 53-1 36 37H0zM40 140l9-74h19l10 74zM42 64h33v6H42zM47 64V50h23v14zM41 50l17-13 18 13z"
            />
            <path
              fill="#fff2c5"
              d="M51 54h14v8H51zm1 18h12l.5 8-14 6zm-3 27 17-7 1 12-20 8z"
            />
          </g>
        ) : scene === 1 ? (
          <g>
            <path
              fill={ink}
              d="M56 140h103l-21 16H75zm51-8V37L66 132zm5 0V58l38 74z"
            />
            <path fill="#fff1cc" d="M101 127V64l-28 63zm16 0V83l23 44z" />
            <path fill={sun} d="M106 43l23 6-23 5z" />
          </g>
        ) : (
          <g>
            <path
              fill={ink}
              d="M0 118l21-23 17 6 47-62 54 73 25-27 36 32v11H0z"
            />
            <path fill="#fff6db" d="M85 43L56 84l19-9 8 8 6-19 19 12z" />
          </g>
        )}
        <path fill={ink} d="M0 146q33 14 66 16t79-8q34-12 55-39v105H0z" />
        <path
          stroke={sea}
          fill="none"
          strokeWidth="2"
          d="M0 154q70 32 140 8t60-30M0 161q70 32 140 8t60-30"
        />
        <path
          stroke={ink}
          strokeWidth="3"
          fill="none"
          d="M130 60q7-3 12 3 5-9 14-8m-34 19q4-3 9 2 4-7 11-7"
        />
        <path
          fill="#fff"
          d="M31 26l2 8 8 2-8 2-2 8-2-8-8-2 8-2zm136 0 2 6 6 2-6 2-2 6-2-6-6-2 6-2z"
        />
      </svg>
      <b>COASTAL</b>
      <strong
        style={{
          fontSize:
            pack.name.length > 23
              ? "8cqw"
              : pack.name.length > 15
                ? "9.5cqw"
                : "12cqw",
        }}
      >
        {pack.name}
      </strong>
      <small>✦　5 CARDS　✦</small>
      <span className="booster-crimp bottom" />
    </div>
  );
});
export default function TearPack({ pack, onRip, onReveal }) {
  const [failed, setFailed] = useState(false),
    [progress, setProgress] = useState(0),
    start = useRef(null),
    done = useRef(false),
    seam = useRef(null),
    furthest = useRef(0),
    completion = useRef(null);
  useEffect(() => {
    seam.current?.focus();
    const refocus = window.setTimeout(() => {
      if (document.activeElement === seam.current?.closest(".world-dialog"))
        seam.current.focus();
    }, 0);
    return () => {
      window.clearTimeout(refocus);
      window.clearTimeout(completion.current);
    };
  }, []);
  function advance(value) {
    value = Math.max(furthest.current, value);
    furthest.current = value;
    setProgress(value);
    if (value >= 1 && !done.current) {
      done.current = true;
      setFailed(false);
      if (onRip()) {
        const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)");
        completion.current = window.setTimeout(
          onReveal,
          reduced?.matches ? 0 : 640,
        );
      } else {
        done.current = false;
        start.current = null;
        furthest.current = 0;
        setProgress(0);
        setFailed(true);
      }
    }
  }
  const edge = progress * 100;
  // Both foil faces share a seam. The irregular part grows with the cut
  // while the closed part still shows the original, unbroken artwork.
  const seamLine = Array.from(
    { length: Math.ceil(edge / 4) },
    (_, i) => `${i * 4}% ${i % 2 ? 11.6 : 10.8}%`,
  )
    .concat(`${edge}% 11%`)
    .join(", ");
  return (
    <div className="tear-stage">
      <p className="tear-instruction">
        {failed
          ? "Couldn't open this pack. Check your bag and try again."
          : progress === 1
            ? "Seal open"
            : progress > 0
              ? "Keep pulling to the right →"
              : "Pull the tab to tear the foil →"}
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
        <div className="tear-stack island-card-back" aria-hidden="true">
          <span>COASTAL</span>
          <i>✧</i>
          <span>CARD CLUB</span>
        </div>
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
              advance(
                e.key === "End"
                  ? 1
                  : Math.min(1, +(furthest.current + 0.1).toFixed(2)),
              );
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
      <p className="tear-keyboard-help">Keyboard · → to tear · End to open</p>
    </div>
  );
}
