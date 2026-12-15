import { useLayoutEffect, useMemo, useRef } from "react";
import CollectionSprite from "./CollectionSprite";
import frames from "./HabitatFrames.json";
import { habitatPlacement, sampleHabitatMotion } from "./HabitatPlacement";
import { habitatForegrounds } from "./HabitatSurfaces";

function paintResidents(elements, residents, species, foreground, elapsed) {
  const atlas = frames[species.art];
  // Aquatic illustrations usually face left. Bug profiles and Ponyo face right.
  const direction =
    species.art.startsWith("fish-") && species.art !== "fish-ponyo" ? -1 : 1;
  residents.forEach((resident, i) => {
    const node = elements[i];
    const [body, shadow] = node.children;
    const sprite = body.firstElementChild;
    const columns = Number(sprite.style.getPropertyValue("--frames")) || 1;
    const pose = sampleHabitatMotion(resident, elapsed);
    const frame = Math.floor((pose.stride % 1) * columns);
    const detailed = atlas && atlas.revision === sprite.dataset.detailRevision;
    const grounded = resident.placement === "surface";
    const contact = grounded ? (detailed ? atlas.contact[frame] : 96) : 50;
    const flat = /sea star|starfish|sand dollar/i.test(species.name);
    const reversed = !flat && detailed && atlas.reversed.includes(frame);
    const face = flat
      ? 1
      : (pose.facing || direction) * direction * (reversed ? -1 : 1);
    const leaning =
      (pose.tilt || 0) + (pose.slope || 0) * 9 * (pose.facing || 1);
    node.style.left = pose.left.toFixed(2) + "%";
    node.style.top = pose.top.toFixed(2) + "%";
    node.style.zIndex = (pose.ground ?? pose.top) < foreground.depth ? 0 : 2;
    node.style.setProperty("--contact-y", contact + "%");
    if (shadow) {
      shadow.style.opacity = pose.air ? 0 : 0.27 / (1 + (pose.lift || 0) * 0.9);
      shadow.style.setProperty(
        "--shadow-drop",
        (pose.ground ?? pose.top) - pose.top + "cqh",
      );
    }
    body.style.transform = `rotate(${leaning.toFixed(2)}deg) scale(${(face * (pose.profile || 1)).toFixed(3)}, ${flat ? 0.72 : 1})`;
    sprite.style.backgroundPositionX =
      columns > 1 ? (frame / (columns - 1)) * 100 + "%" : "0%";
  });
}

export default function HabitatResidents({
  species,
  quantity,
  paused,
  aquatic = false,
  home = "terrarium",
}) {
  const residents = useMemo(
    () => habitatPlacement(species, quantity, home, aquatic),
    [species, quantity, home, aquatic],
  );
  const residentsRef = useRef(null);
  const clock = useRef({ residents, elapsed: 0 });
  const painting = aquatic ? "aquarium" : home;
  const foreground =
    habitatForegrounds[painting] || habitatForegrounds.terrarium;

  useLayoutEffect(() => {
    const elements = Array.from(residentsRef.current.children);
    if (clock.current.residents !== residents)
      clock.current = { residents, elapsed: 0 };
    const animation = clock.current;
    const motion = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    let previous;
    let frame;
    const paint = () =>
      paintResidents(
        elements,
        residents,
        species,
        foreground,
        animation.elapsed,
      );
    const tick = (time) => {
      // Time spent in another browser tab should never skip a landing or turn.
      if (previous != null)
        animation.elapsed += Math.min(50, time - previous) / 1000;
      previous = time;
      paint();
      frame = requestAnimationFrame(tick);
    };
    const sync = () => {
      cancelAnimationFrame(frame);
      previous = undefined;
      paint();
      if (!paused && !motion?.matches) frame = requestAnimationFrame(tick);
    };
    sync();
    motion?.addEventListener?.("change", sync);
    return () => {
      cancelAnimationFrame(frame);
      motion?.removeEventListener?.("change", sync);
    };
  }, [paused, residents, species, foreground]);

  return (
    <span
      ref={residentsRef}
      className={
        "habitat-residents " + (aquatic ? "is-aquatic" : "is-terrestrial")
      }
      aria-label={`${quantity} ${species.name} residents`}
      style={{
        "--habitat-painting": `url(/world/collections/${painting}.webp)`,
        "--habitat-foreground": `polygon(${foreground.outline.map(([x, y]) => `${x}% ${y}%`).join(", ")})`,
      }}
    >
      {residents.map((resident, i) => (
        <span
          key={i}
          className="habitat-resident"
          data-placement={resident.placement}
          data-motion={resident.motion}
          style={{
            "--resident-scale": resident.scale,
            filter: resident.hue ? `hue-rotate(${resident.hue}deg)` : undefined,
          }}
        >
          <span className="habitat-resident-body">
            <CollectionSprite
              asset={species.art}
              label={`${species.name} ${i + 1}`}
            />
          </span>
          {resident.placement === "surface" && (
            <span className="habitat-resident-shadow" aria-hidden="true" />
          )}
        </span>
      ))}
    </span>
  );
}
