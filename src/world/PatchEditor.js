import { useRef, useState } from "react";
import {
  blankPatch,
  drawStitches,
  fillStitches,
  transformStitches,
  patchSize,
  stamps,
} from "./ClothingPatch";

export function StitchSample({ grid, inks }) {
  return (
    <svg viewBox="0 0 8 8" aria-hidden="true" shapeRendering="crispEdges">
      {grid
        .split("")
        .map(
          (code, i) =>
            code !== "0" && (
              <rect
                key={i}
                x={i % 8}
                y={Math.floor(i / 8)}
                width="1"
                height="1"
                fill={inks[Number(code) - 1]}
              />
            ),
        )}
    </svg>
  );
}
const sideName = { front: "Front", back: "Back" };
const arrows = {
  ArrowLeft: -1,
  ArrowRight: 1,
  ArrowUp: -patchSize,
  ArrowDown: patchSize,
};

export default function PatchEditor({ patch, side, setSide, onChange }) {
  const [ink, setInk] = useState("1");
  const [mirror, setMirror] = useState(false);
  const [bucket, setBucket] = useState(false);
  const [cursor, setCursor] = useState(0);
  const active = useRef(null);
  const other = side === "front" ? "back" : "front";
  const grid = patch[side];
  const update = (next, group) => {
    if (next !== grid) onChange({ ...patch, [side]: next }, group);
  };
  function indexAt(e) {
    const box = e.currentTarget.getBoundingClientRect();
    const col = Math.floor((patchSize * (e.clientX - box.left)) / box.width);
    const row = Math.floor((patchSize * (e.clientY - box.top)) / box.height);
    return col < 0 || col >= patchSize || row < 0 || row >= patchSize
      ? null
      : row * patchSize + col;
  }
  function stroke(e) {
    const drag = active.current;
    if (!drag || drag.pointer !== e.pointerId) return;
    const index = indexAt(e);
    if (index !== null && index !== drag.last) {
      drag.grid = drawStitches(
        drag.grid,
        drag.last ?? index,
        index,
        ink,
        mirror,
      );
      update(drag.grid, drag);
    }
    drag.last = index;
  }
  function start(e) {
    if (e.button !== 0 || active.current) return;
    e.preventDefault();
    if (bucket) {
      const index = indexAt(e);
      if (index !== null) update(fillStitches(grid, index, ink, mirror));
      return;
    }
    e.currentTarget.setPointerCapture(e.pointerId);
    active.current = { pointer: e.pointerId, grid, last: null };
    stroke(e);
  }
  function stop(e) {
    if (active.current?.pointer === e.pointerId) active.current = null;
  }
  function move(e, i) {
    if (!Object.hasOwn(arrows, e.key)) return;
    e.preventDefault();
    const next = i + arrows[e.key];
    if (
      next < 0 ||
      next >= grid.length ||
      (Math.abs(arrows[e.key]) === 1 &&
        Math.floor(next / 8) !== Math.floor(i / 8))
    )
      return;
    setCursor(next);
    e.currentTarget.parentElement.children[next].focus();
  }
  return (
    <section className="stitch-editor" aria-label="Patch workshop">
      <div className="stitch-sides">
        {Object.entries(sideName).map(([id, title]) => (
          <button
            key={id}
            aria-pressed={side === id}
            onClick={() => setSide(id)}
          >
            {title}
          </button>
        ))}
        <button aria-pressed={mirror} onClick={() => setMirror(!mirror)}>
          Mirror
        </button>
      </div>
      <div className="stitch-work">
        <div
          className="stitch-grid"
          role="group"
          aria-label={
            sideName[side] +
            " patch, 8 by 8. Use arrow keys and Space to paint."
          }
          onPointerDown={start}
          onPointerMove={stroke}
          onPointerUp={stop}
          onPointerCancel={stop}
          onLostPointerCapture={stop}
        >
          {grid.split("").map((code, i) => (
            <button
              key={i}
              className={
                (i + Math.floor(i / patchSize)) % 2 === 0
                  ? "stitch-alt"
                  : undefined
              }
              tabIndex={cursor === i ? 0 : -1}
              onFocus={() => setCursor(i)}
              aria-label={
                "Row " +
                (1 + Math.floor(i / 8)) +
                ", column " +
                (1 + (i % 8)) +
                ", " +
                (code === "0" ? "empty" : "ink " + code)
              }
              style={{
                backgroundColor:
                  code === "0" ? undefined : patch.inks[Number(code) - 1],
              }}
              onKeyDown={(e) => move(e, i)}
              onClick={(e) => {
                if (e.detail === 0)
                  update(
                    bucket
                      ? fillStitches(grid, i, ink, mirror)
                      : drawStitches(grid, i, i, ink, mirror),
                  );
              }}
            />
          ))}
        </div>
        <div className="stitch-tools">
          <div className="stitch-pens">
            {patch.inks.map((color, i) => (
              <button
                key={i}
                aria-label={"Ink " + (i + 1)}
                aria-pressed={ink === String(i + 1)}
                onClick={() => setInk(String(i + 1))}
              >
                <i style={{ background: color }} />
              </button>
            ))}
            <button aria-pressed={ink === "0"} onClick={() => setInk("0")}>
              Erase
            </button>
          </div>
          <label className="stitch-color">
            Ink color
            <input
              type="color"
              value={patch.inks[Number(ink) - 1] || patch.inks[0]}
              disabled={ink === "0"}
              onChange={(e) =>
                onChange({
                  ...patch,
                  inks: patch.inks.map((c, i) =>
                    i === Number(ink) - 1 ? e.target.value : c,
                  ),
                })
              }
            />
          </label>
          <div
            className="stitch-stamps"
            role="group"
            aria-label="Stamp a starting design"
          >
            {Object.entries(stamps).map(([name, rows]) => (
              <button
                key={name}
                aria-label={"Stamp " + name}
                title={name}
                onClick={() => update(rows.join(""))}
              >
                <StitchSample grid={rows.join("")} inks={patch.inks} />
              </button>
            ))}
          </div>
          <div className="stitch-actions">
            <button
              onClick={() => onChange({ ...patch, [other]: grid })}
              disabled={grid === blankPatch || grid === patch[other]}
            >
              Copy to {other}
            </button>
            <button
              onClick={() => update(blankPatch)}
              disabled={grid === blankPatch}
            >
              Clear
            </button>
          </div>
          <div className="stitch-actions stitch-transform">
            <button aria-pressed={bucket} onClick={() => setBucket(!bucket)}>
              Fill
            </button>
            <button
              disabled={grid === blankPatch}
              onClick={() => update(transformStitches(grid, true))}
            >
              Rotate
            </button>
            <button
              disabled={grid === blankPatch}
              onClick={() => update(transformStitches(grid, false))}
            >
              Flip
            </button>
          </div>
        </div>
      </div>
      <p className="wardrobe-note">
        {bucket
          ? "Fill is on. Select a connected area to recolor it. Turn off Fill to draw."
          : "Draw on the grid or start with a stamp. Mirror paints both halves of the grid."}{" "}
        Front and back share ink colors.
      </p>
    </section>
  );
}
