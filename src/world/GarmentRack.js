import { useState } from "react";
import {
  accessories,
  baseOptions,
  bottomStyles,
  bottoms,
  hairColors,
  hairstyles,
  hats,
  collarStyles,
  patterns,
  motifs,
  sleeveStyles,
  stylesFor,
  topStyles,
  tops,
} from "./CustomWardrobe";
import { fabrics } from "./Fabric";
import WardrobePreview from "./WardrobePreview";

const combinations = [
  ["Salt air", "#f2ebd4", "#5377a2", "#2d887e"],
  ["Sunset", "#e47755", "#543f62", "#ffc76c"],
  ["Lagoon", "#247d83", "#b4e3ce", "#f1b24a"],
  ["Orchid", "#ac88c7", "#374975", "#ebabc2"],
  ["Canyon", "#c79b68", "#5f7549", "#9c483f"],
  ["Midnight", "#293241", "#516070", "#eee4ca"],
];
const groups = [
  [
    "Tops",
    ["top", "customTopColor", "topFabric", "topStyle", "sleeves", "collar"],
  ],
  ["Bottoms", ["bottom", "customBottomColor", "bottomFabric", "bottomStyle"]],
  ["Details", ["motif", "pattern", "accentColor"]],
  ["Hair", ["hair", "hairColor"]],
  ["Gear", ["hat", "accessory", "hatColor", "accessoryColor"]],
];
export function shufflePieces(look, random, locks) {
  const next = { ...random, base: look.base, patch: look.patch };
  for (const [name, fields] of groups)
    if (locks.includes(name)) for (const key of fields) next[key] = look[key];
  return next;
}

function Samples({ character, look, field, options, crop, edit, label }) {
  return (
    <div className="rack-tiles" role="group" aria-label={label}>
      {options.map(([id, name]) => (
        <button
          key={id || "default"}
          onClick={() => edit(field, id)}
          aria-pressed={look[field] === id}
        >
          <WardrobePreview
            character={character}
            look={{ ...look, [field]: id, enabled: true }}
            direction={0}
            action="pose"
            crop={field === "accessory" && id === "glasses" ? "head" : crop}
            thumbnail
          />
          <span>{name.name || name}</span>
        </button>
      ))}
    </div>
  );
}
function Chips({ look, field, options, label, edit }) {
  return (
    <div className="rack-chips" role="group" aria-label={label}>
      {Object.entries(options).map(([id, name]) => (
        <button
          key={id}
          aria-pressed={look[field] === id}
          onClick={() => edit(field, id)}
        >
          <i data-sample={id} aria-hidden="true" />
          {name}
        </button>
      ))}
    </div>
  );
}
function Dyes({ label, options, look, field, custom, edit }) {
  const active = options?.[look[field]],
    color = look[custom] || active?.color || "#55897a";
  return (
    <div className="rack-dyes">
      <div className="rack-label">
        <strong>{label}</strong>
        <span>{look[custom] || active?.name || "Original"}</span>
        {custom && (
          <>
            <input
              type="color"
              aria-label={label}
              value={color}
              onChange={(e) => edit(custom, e.target.value)}
            />
            <button
              aria-label={"Auto " + label.toLowerCase()}
              disabled={!look[custom]}
              onClick={() =>
                edit(custom, custom === "accentColor" ? "#c7a14f" : null)
              }
            >
              Auto
            </button>
          </>
        )}
      </div>
      <div className="rack-palette">
        {Object.entries(options || tops).map(([id, { name, color }]) => {
          if (!field && !color) return null;
          return (
            <button
              key={id}
              aria-pressed={
                field
                  ? !look[custom] && look[field] === id
                  : look[custom] === color
              }
              aria-label={label + " · " + name}
              title={name}
              onClick={() => (field ? edit(field, id) : edit(custom, color))}
            >
              <i style={{ backgroundColor: color || "transparent" }} />
            </button>
          );
        })}
      </div>
    </div>
  );
}
export default function GarmentRack({
  character,
  look,
  edit,
  change,
  locks,
  toggleLock,
  section,
  setSection,
}) {
  const top = section === "Tops",
    garment = top ? "top" : "bottom",
    props = { look, edit };
  const [showPalettes, setShowPalettes] = useState(false);
  const tiles = (label, field, options, crop) => (
    <Samples
      {...props}
      character={character}
      label={label}
      field={field}
      options={Object.entries(options)}
      crop={crop}
    />
  );
  const chips = (label, field, options) => (
    <Chips {...props} label={label} field={field} options={options} />
  );
  const locked = locks.includes(section);
  return (
    <div className="garment-rack">
      <div className="rack-tabs" role="group" aria-label="Clothing categories">
        {[...groups.map(([name]) => name), "Base"].map((name) => (
          <button
            aria-pressed={section === name}
            key={name}
            onClick={() => setSection(name)}
          >
            {name}
            {locks.includes(name) && " •"}
          </button>
        ))}
      </div>
      <div className="rack-heading">
        <strong>{section === "Base" ? "Illustrated outfit" : section}</strong>
        {section !== "Base" && (
          <button aria-pressed={locked} onClick={() => toggleLock(section)}>
            {locked ? "Locked for shuffle" : "Lock for shuffle"}
          </button>
        )}
      </div>
      {section === "Base" && (
        <Samples
          {...props}
          character={character}
          label="Illustrated outfit"
          field="base"
          options={baseOptions(character).map(({ id, name }) => [id, name])}
        />
      )}
      {(top || section === "Bottoms") && (
        <>
          {tiles(
            top ? "Top style" : "Bottom style",
            garment + "Style",
            top ? topStyles : bottomStyles,
            garment,
          )}
          <Dyes
            {...props}
            field={garment}
            options={top ? tops : bottoms}
            custom={top ? "customTopColor" : "customBottomColor"}
            label={top ? "Top color" : "Bottom color"}
          />
          {chips(
            top ? "Top texture" : "Bottom texture",
            garment + "Fabric",
            fabrics,
          )}
          {top && (
            <>
              {chips("Sleeve style", "sleeves", sleeveStyles)}
              {chips("Collar", "collar", collarStyles)}
            </>
          )}
        </>
      )}
      {section === "Details" && (
        <>
          <Dyes {...props} custom="accentColor" label="Trim color" />
          {chips("Pattern", "pattern", patterns)}
          {tiles("Chest motif", "motif", motifs, "top")}
        </>
      )}
      {section === "Gear" && (
        <>
          {tiles("Hat", "hat", hats, "head")}
          {look.hat !== "original" && (
            <Dyes {...props} custom="hatColor" label="Hat color" />
          )}
          {tiles("Accessory", "accessory", accessories, "top")}
          {look.accessory !== "none" && (
            <Dyes {...props} custom="accessoryColor" label="Accessory color" />
          )}
        </>
      )}
      {section === "Hair" && (
        <>
          <Dyes
            {...props}
            field="hairColor"
            options={hairColors}
            label="Hair color"
          />
          {tiles(
            "Hairstyle",
            "hair",
            Object.fromEntries(
              stylesFor(character).map((id) => [id, hairstyles[id]]),
            ),
            "head",
          )}
        </>
      )}
      <div className="rack-colorways">
        <button
          aria-expanded={showPalettes}
          onClick={() => setShowPalettes(!showPalettes)}
        >
          {showPalettes ? "−" : "+ "} Coordinated colors
        </button>
        {showPalettes && (
          <div>
            {combinations.map(
              ([name, customTopColor, customBottomColor, accentColor]) => (
                <button
                  key={name}
                  onClick={() =>
                    change({ customTopColor, customBottomColor, accentColor })
                  }
                >
                  <i
                    style={{
                      background: `linear-gradient(110deg,${customTopColor} 40%,${customBottomColor} 40% 72%,${accentColor} 72%)`,
                    }}
                  />
                  {name}
                </button>
              ),
            )}
          </div>
        )}
      </div>
    </div>
  );
}
