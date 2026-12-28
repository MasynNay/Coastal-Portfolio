import { useEffect, useRef, useState } from "react";
import { artwork, drawSprite } from "./art";
import { imageSource } from "./ImageSource";
import { characterAsset } from "./Wardrobe";
import {
  accessories,
  baseOptions,
  bottomStyles,
  bottoms,
  cleanLook,
  deleteOutfitSlot,
  hairColors,
  hairstyles,
  hats,
  collarStyles,
  patterns,
  motifs,
  presetLook,
  randomLook,
  readOutfitSlots,
  sleeveStyles,
  stylesFor,
  themes,
  topStyles,
  tops,
  upsertOutfitSlot,
} from "./CustomWardrobe";
import { characters } from "./config";
import "./WardrobeStudio.css";

function WardrobePreview({ character, look, direction, action }) {
  const canvas = useRef(null);
  const base = characterAsset(character, look.base);
  const asset =
    action === "walk"
      ? base
      : artwork[base + "-" + action]
        ? base + "-" + action
        : base;
  useEffect(() => {
    const sheet = artwork[asset];
    const context = canvas.current?.getContext("2d");
    if (!sheet || !context) return;
    const image = new Image();
    let timer,
      active = true;
    const started = performance.now();
    const paint = () => {
      if (!active) return;
      context.clearRect(0, 0, 280, 240);
      context.fillStyle = "#15252170";
      context.beginPath();
      context.ellipse(140, 211, 48, 9, 0, 0, Math.PI * 2);
      context.fill();
      drawSprite(
        context,
        image,
        sheet,
        140,
        210,
        (155 * sheet.ch) / sheet.bodyHeight,
        action === "climb" ? 4 : action === "cheer" ? 0 : direction,
        true,
        performance.now() - started,
        undefined,
        1,
        { ...look, enabled: true },
      );
    };
    image.onload = () => {
      if (!active) return;
      paint();
      timer = setInterval(paint, 80);
    };
    image.src = imageSource(sheet);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [asset, action, direction, look]);
  return (
    <canvas
      ref={canvas}
      width={280}
      height={240}
      role="img"
      aria-label="Live preview of the selected character's clothes"
    />
  );
}

const choices = (options) =>
  Object.entries(options).map(([id, value]) => ({
    id,
    name: typeof value === "string" ? value : value.name,
    color: value.color,
  }));

export default function WardrobeStudio({
  character,
  outfit,
  saved,
  onWear,
  onRestore,
}) {
  const [look, setLook] = useState(() =>
    cleanLook(character, saved || { base: outfit }),
  );
  const [direction, setDirection] = useState(0);
  const [action, setAction] = useState("walk");
  const [note, setNote] = useState("");
  const [slotName, setSlotName] = useState("My Outfit");
  const [editingSlot, setEditingSlot] = useState(null);
  const [slots, setSlots] = useState(() => readOutfitSlots()[character] || []);
  const person = characters.find((entry) => entry.id === character);
  useEffect(() => {
    setLook(cleanLook(character, saved || { base: outfit }));
    setSlots(readOutfitSlots()[character] || []);
    setSlotName("My Outfit");
    setEditingSlot(null);
  }, [character, outfit, saved]);
  const edit = (key, value) => {
    setLook((current) =>
      cleanLook(character, { ...current, [key]: value, enabled: true }),
    );
    setNote("");
  };
  const fields = [
    ["top", "Shirt / top", choices(tops)],
    ["bottom", "Pants / skirt", choices(bottoms)],
    ["hat", "Hat", choices(hats)],
    ["accessory", "Accessory", choices(accessories)],
    [
      "hair",
      "Hairstyle",
      stylesFor(character).map((id) => ({ id, name: hairstyles[id] })),
    ],
    ["hairColor", "Hair color", choices(hairColors)],
    ["topStyle", "Top silhouette", choices(topStyles)],
    ["bottomStyle", "Bottom silhouette", choices(bottomStyles)],
    ["pattern", "Pattern", choices(patterns)],
    ["sleeves", "Sleeve style", choices(sleeveStyles)],
    ["collar", "Collar", choices(collarStyles)],
    ["motif", "Chest motif", choices(motifs)],
  ];
  const colorFields = [
    ["customTopColor", "Top color", tops[look.top]?.color || "#5b7770"],
    [
      "customBottomColor",
      "Bottom color",
      bottoms[look.bottom]?.color || "#536070",
    ],
    ["accentColor", "Trim color", "#c7a14f"],
  ];
  return (
    <div className="wardrobe-studio">
      <div className="wardrobe-intro">
        <p>{person?.name}&apos;s dressing room</p>
        <span>
          Mix theme presets, your illustrated outfits, garment colors, hats and
          accessories. Your personal look stays saved on this device.
        </span>
      </div>
      <div className="wardrobe-layout">
        <section className="wardrobe-preview-card" aria-label="Outfit preview">
          <WardrobePreview
            character={character}
            look={look}
            direction={direction}
            action={action === "cheer" ? "climb" : action}
          />
          <div className="wardrobe-preview-controls">
            <label>
              Preview action
              <select
                value={action}
                onChange={(e) => setAction(e.target.value)}
              >
                <option value="walk">Walk</option>
                <option value="run">Run</option>
                <option value="climb">Climb</option>
                <option value="water-ride">Seated</option>
              </select>
            </label>
            <label>
              View
              <select
                value={direction}
                onChange={(e) => setDirection(Number(e.target.value))}
                disabled={action === "climb"}
              >
                <option value={0}>Front</option>
                <option value={2}>Right</option>
                <option value={4}>Back</option>
                <option value={6}>Left</option>
              </select>
            </label>
          </div>
          <button
            className="wardrobe-wear"
            onClick={() => {
              onWear({ ...look, enabled: true });
              setNote("Look equipped and saved.");
            }}
          >
            Wear This Look
          </button>
          <button
            className="wardrobe-restore"
            onClick={() => {
              onRestore();
              setNote("Original outfits restored.");
            }}
          >
            Restore Original Outfits
          </button>
          <p role="status" className="wardrobe-status">
            {note}
          </p>
        </section>
        <section className="wardrobe-options" aria-label="Customize outfit">
          <h3>Theme Closet</h3>
          <div className="wardrobe-themes">
            {themes.map((theme) => (
              <button
                key={theme.name}
                type="button"
                onClick={() => {
                  setLook(presetLook(character, theme));
                  setNote("");
                }}
              >
                <span
                  className="wardrobe-theme-swatch"
                  style={{ background: tops[theme.top]?.color || "#bcb5a3" }}
                  aria-hidden="true"
                />
                <span>
                  <strong>{theme.name}</strong>
                  <small>{theme.inspiration}</small>
                </span>
              </button>
            ))}
          </div>
          <h3>Make It Your Own</h3>
          <div className="wardrobe-designer-actions">
            <button
              type="button"
              onClick={() => {
                setLook(randomLook(character));
                setEditingSlot(null);
                setNote("A new design was generated.");
              }}
            >
              Randomize Design
            </button>
            <button
              type="button"
              onClick={() => {
                setLook(cleanLook(character, { base: outfit }));
                setEditingSlot(null);
                setNote("Design reset to the character's original look.");
              }}
            >
              Reset Design
            </button>
          </div>
          <label className="wardrobe-base">
            Illustrated outfit
            <select
              value={look.base || ""}
              onChange={(e) => edit("base", e.target.value || null)}
            >
              {baseOptions(character).map((base) => (
                <option key={base.id || "default"} value={base.id || ""}>
                  {base.name}
                </option>
              ))}
            </select>
          </label>
          <div className="wardrobe-fields">
            {fields.map(([key, label, options]) => (
              <label key={key}>
                {label}
                <span className="wardrobe-select">
                  {options.find((o) => o.id === look[key])?.color && (
                    <i
                      style={{
                        background: options.find((o) => o.id === look[key])
                          .color,
                      }}
                      aria-hidden="true"
                    />
                  )}
                  <select
                    value={look[key]}
                    onChange={(e) => edit(key, e.target.value)}
                  >
                    {options.map((option) => (
                      <option key={option.id} value={option.id}>
                        {option.name}
                      </option>
                    ))}
                  </select>
                </span>
              </label>
            ))}
          </div>
          <div className="wardrobe-colors" aria-label="Custom color palette">
            {colorFields.map(([key, label, fallback]) => (
              <label key={key}>
                {label}
                <span className="wardrobe-color-input">
                  <input
                    type="color"
                    value={look[key] || fallback}
                    onChange={(e) => edit(key, e.target.value)}
                    aria-label={label}
                  />
                  <code>{look[key] || "Auto"}</code>
                  {look[key] && key !== "accentColor" && (
                    <button
                      type="button"
                      className="wardrobe-auto-color"
                      onClick={() => edit(key, null)}
                    >
                      Auto
                    </button>
                  )}
                </span>
              </label>
            ))}
          </div>
          <section className="wardrobe-slots" aria-label="Saved looks">
            <h3>Saved Looks</h3>
            <div className="wardrobe-save-row">
              <input
                value={slotName}
                maxLength={32}
                onChange={(e) => setSlotName(e.target.value)}
                aria-label="Saved look name"
                placeholder="Name this look"
              />
              <button
                type="button"
                onClick={() => {
                  const next = upsertOutfitSlot(
                    character,
                    slotName,
                    look,
                    editingSlot,
                  );
                  setSlots(next[character] || []);
                  setSlotName("My Outfit");
                  setEditingSlot(null);
                  setNote("Look saved on this device.");
                }}
              >
                {editingSlot ? "Update Look" : "Save Look"}
              </button>
            </div>
            {slots.length ? (
              <div className="wardrobe-slot-list">
                {slots.map((slot) => (
                  <div className="wardrobe-slot" key={slot.id}>
                    <span>
                      <strong>{slot.name}</strong>
                      <small>
                        {slot.look.topStyle === "classic"
                          ? "Custom design"
                          : topStyles[slot.look.topStyle]?.name}
                      </small>
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setLook(cleanLook(character, slot.look));
                        setSlotName(slot.name);
                        setEditingSlot(slot.id);
                        setNote(`Editing ${slot.name}.`);
                      }}
                    >
                      Load
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onWear({ ...slot.look, enabled: true });
                        setNote(`${slot.name} equipped and saved.`);
                      }}
                    >
                      Wear
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete ${slot.name}`}
                      onClick={() => {
                        const next = deleteOutfitSlot(character, slot.id);
                        setSlots(next[character] || []);
                        if (editingSlot === slot.id) {
                          setEditingSlot(null);
                          setSlotName("My Outfit");
                        }
                        setNote("Saved look deleted.");
                      }}
                    >
                      Delete
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="wardrobe-empty">
                Save a design here so it is ready the next time you visit the
                closet.
              </p>
            )}
          </section>
          <p className="wardrobe-note">
            Designs keep the authored character animation while adding editable
            colors, silhouettes, patterns, hats, hair and accessories. Saved
            looks stay on this device and are included in island backups.
          </p>
        </section>
      </div>
    </div>
  );
}
