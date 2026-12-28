import { useEffect, useRef, useState } from "react";
import { artwork, drawSprite } from "./art";
import { imageSource } from "./ImageSource";
import { activityAsset, characterAsset } from "./Wardrobe";
import PatchEditor, { StitchSample } from "./PatchEditor";
import { blankPatch, hasPatch } from "./ClothingPatch";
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
  maxOutfitSlots,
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

function WardrobePreview({
  character,
  look,
  direction,
  action,
  zoom,
  thumbnail = false,
}) {
  const canvas = useRef(null);
  const [loaded, setLoaded] = useState(null);
  const asset = activityAsset(character, look.base, action, artwork);
  // A brush stroke can update several cells in a single frame. Only changing
  // the base or motion needs to load a new sheet.
  useEffect(() => {
    const image = new Image();
    image.onload = () => setLoaded({ asset, image });
    image.onerror = () => setLoaded({ asset, error: true });
    image.src = imageSource(artwork[asset]);
    return () => {
      image.onload = image.onerror = null;
    };
  }, [asset]);
  useEffect(() => {
    const sheet = artwork[asset];
    const context = canvas.current?.getContext("2d");
    if (!context) return;
    context.clearRect(0, 0, 280, 240);
    if (loaded?.asset !== asset || !loaded.image) return;
    const started = performance.now();
    const paint = () => {
      context.clearRect(0, 0, 280, 240);
      if (!zoom && !thumbnail) {
        context.fillStyle = "#10282566";
        context.beginPath();
        context.ellipse(140, 213, 47, 8, 0, 0, Math.PI * 2);
        context.fill();
      }
      drawSprite(
        context,
        loaded.image,
        sheet,
        140,
        zoom ? 320 : thumbnail ? 228 : 212,
        ((zoom ? 460 : thumbnail ? 186 : 166) * sheet.ch) / sheet.bodyHeight,
        action === "climb" ? 4 : direction,
        action !== "pose",
        performance.now() - started,
        undefined,
        1,
        look,
      );
    };
    paint();
    if (action === "pose") return;
    const timer = setInterval(paint, 60);
    return () => clearInterval(timer);
  }, [asset, loaded, action, direction, look, zoom, thumbnail]);
  if (thumbnail)
    return <canvas ref={canvas} width={280} height={240} aria-hidden="true" />;
  return (
    <div className="wardrobe-stage">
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
  );
}

function Fields({ fields, look, edit }) {
  return (
    <div className="wardrobe-fields">
      {fields.map(([key, label, options]) => (
        <label key={key}>
          {label}
          <select
            value={look[key] || ""}
            onChange={(e) => edit(key, e.target.value || null)}
          >
            {(Array.isArray(options)
              ? options
              : Object.entries(options).map(([id, o]) => ({
                  id,
                  name: o.name || o,
                }))
            ).map(({ id, name }) => (
              <option key={id || "default"} value={id || ""}>
                {name}
              </option>
            ))}
          </select>
        </label>
      ))}
    </div>
  );
}

function SavedLooks({ character, closet, load, remove, wear, borrow }) {
  const [pending, setPending] = useState(null);
  const [owner, setOwner] = useState(character);
  const sources = characters.filter(
    (c) => c.id === character || closet[c.id]?.length,
  );
  const slots = closet[owner] || [];
  const own = owner === character;
  return (
    <section className="wardrobe-slots" aria-label="Saved looks">
      {sources.length > 1 && (
        <label className="wardrobe-source">
          Browse closet
          <select
            value={owner}
            onChange={(e) => {
              setPending(null);
              setOwner(e.target.value);
            }}
          >
            {sources.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} · {closet[c.id]?.length || 0} saved
              </option>
            ))}
          </select>
        </label>
      )}
      {own ? (
        <h3>
          Saved looks · {slots.length} / {maxOutfitSlots}
        </h3>
      ) : (
        <p className="wardrobe-note">
          Try the clothes on your current character, keeping their base and
          hair. The original stays in this closet.
        </p>
      )}
      {!slots.length && (
        <p>
          Give your design a name and choose Save Look. Each explorer has a
          separate closet on this device.
        </p>
      )}
      {slots.map((slot) => {
        const { patch, topStyle, pattern } = slot.look;
        return (
          <div key={slot.id} className="wardrobe-slot">
            <div className="wardrobe-sample">
              <WardrobePreview
                character={owner}
                look={slot.look}
                direction={0}
                action="pose"
                thumbnail
              />
              {hasPatch(patch) && (
                <StitchSample
                  grid={patch.front === blankPatch ? patch.back : patch.front}
                  inks={patch.inks}
                />
              )}
            </div>
            <div className="wardrobe-slot-title">
              <strong>{slot.name}</strong>
              <span>
                {topStyles[topStyle].name} · {patterns[pattern]}
              </span>
            </div>
            {pending === slot.id ? (
              <div className="wardrobe-slot-actions">
                <button onClick={() => setPending(null)}>Cancel</button>
                <button
                  className="wardrobe-remove"
                  onClick={() => {
                    remove(slot);
                    setPending(null);
                  }}
                >
                  Confirm delete
                </button>
              </div>
            ) : (
              <div className="wardrobe-slot-actions">
                {own ? (
                  <>
                    <button onClick={() => load(slot)}>Load</button>
                    <button onClick={() => wear(slot)}>Wear</button>
                  </>
                ) : (
                  <button onClick={() => borrow(slot, false)}>
                    Try outfit
                  </button>
                )}
                {hasPatch(patch) && (
                  <button onClick={() => borrow(slot, true)}>Use patch</button>
                )}
                {own && (
                  <button
                    aria-label={"Delete " + slot.name}
                    onClick={() => setPending(slot.id)}
                  >
                    Delete
                  </button>
                )}
              </div>
            )}
          </div>
        );
      })}
      <p className="wardrobe-note">
        Inventory → Save Backup includes your saved looks and drawings.
      </p>
    </section>
  );
}
export default function WardrobeStudio({
  character,
  outfit,
  room,
  saved,
  onWear,
  onRestore,
}) {
  const [history, setHistory] = useState(() => ({
    past: [],
    future: [],
    look: cleanLook(character, saved?.enabled ? saved : { base: outfit }),
  }));
  const { look, past, future } = history;
  const [direction, setDirection] = useState(0);
  const [action, setAction] = useState("pose");
  const [zoom, setZoom] = useState(false);
  const [section, setSection] = useState("Design");
  const [side, setSide] = useState("front");
  const [note, setNote] = useState("");
  const [slotName, setSlotName] = useState("");
  const [editingSlot, setEditingSlot] = useState(null);
  const [closet, setCloset] = useState(() => readOutfitSlots());
  const slots = closet[character] || [];
  const person = characters.find((c) => c.id === character);
  const asset = characterAsset(character, look.base);
  const actions = Object.entries({
    pose: "Still",
    walk: "Walk",
    run: "Run",
    climb: "Climb",
    "water-ride": "Seated",
  }).filter(
    ([id]) => ["pose", "walk"].includes(id) || artwork[asset + "-" + id],
  );
  const motion = actions.some(([id]) => id === action) ? action : "pose";
  function change(values, group, replace = false) {
    setHistory((h) => ({
      past:
        group && h.group === group ? h.past : [...h.past.slice(-39), h.look],
      look: cleanLook(character, {
        ...(replace ? {} : h.look),
        ...values,
        enabled: true,
      }),
      future: [],
      group,
    }));
    setNote("");
  }
  function step(forward) {
    if (forward ? !future.length : !past.length) return;
    setHistory(
      forward
        ? { past: [...past, look], look: future[0], future: future.slice(1) }
        : {
            past: past.slice(0, -1),
            look: past.at(-1),
            future: [look, ...future],
          },
    );
    setNote("");
  }
  function edit(key, value) {
    const values = { [key]: value };
    if (key === "top") values.customTopColor = null;
    if (key === "bottom") values.customBottomColor = null;
    change(values);
  }
  function face(id) {
    setSide(id);
    setDirection(id === "front" ? 0 : 4);
    setAction("pose");
  }
  function navigate(id) {
    setSection(id);
    if (id === "Draw") face(side);
    setZoom(id === "Draw");
  }
  function startNew(next) {
    setEditingSlot(null);
    setSlotName("");
    change(next, null, true);
  }
  function save(copy = false) {
    try {
      const id = copy ? null : editingSlot;
      const name = copy ? slotName.slice(0, 27) + " copy" : slotName;
      const updated = upsertOutfitSlot(character, name, look, id);
      const next = updated[character];
      const slot = id ? next.find((s) => s.id === id) : next[0];
      setCloset(updated);
      setEditingSlot(slot.id);
      setSlotName(slot.name);
      setNote("Saved “" + slot.name + "” on this device.");
    } catch (error) {
      setNote(error.message);
    }
  }
  function remove(slot) {
    try {
      setCloset(deleteOutfitSlot(character, slot.id));
      if (slot.id === editingSlot) {
        setEditingSlot(null);
        setSlotName("");
      }
      setNote("Deleted “" + slot.name + "”.");
    } catch (error) {
      setNote(error.message);
    }
  }
  function load(slot) {
    setHistory({
      look: cleanLook(character, { ...slot.look, enabled: true }),
      past: [],
      future: [],
    });
    setEditingSlot(slot.id);
    setSlotName(slot.name);
    setNote("Editing “" + slot.name + "”.");
    navigate("Design");
    face("front");
  }
  function borrow(slot, patchOnly) {
    if (patchOnly) {
      change({ patch: slot.look.patch });
      navigate("Draw");
      face(slot.look.patch.front === blankPatch ? "back" : "front");
      setNote("Copied both sides and inks from “" + slot.name + "”.");
    } else {
      startNew({
        ...slot.look,
        base: look.base,
        hair: look.hair,
        hairColor: look.hairColor,
      });
      setSlotName(slot.name);
      navigate("Design");
      face("front");
      setNote("Trying “" + slot.name + "”. Save a copy or wear it.");
    }
  }
  function wear(slot) {
    if (slot) load(slot);
    const ok = onWear({ ...(slot?.look ?? look), enabled: true });
    setNote(
      ok === false
        ? "Equipped for this session only. Browser storage is unavailable."
        : slot
          ? "Wearing “" + slot.name + "”."
          : "Look equipped and saved.",
    );
  }
  function restore() {
    const ok = onRestore();
    startNew({ base: character === "masyn" ? room : null });
    setNote(
      ok === false
        ? "Restored for this session only. Browser storage is unavailable."
        : "Original outfits restored.",
    );
  }
  const colorFields = [
    ["customTopColor", "Top color", tops[look.top].color || "#5b7770"],
    [
      "customBottomColor",
      "Bottom color",
      bottoms[look.bottom].color || "#536070",
    ],
    ["accentColor", "Trim color", "#c7a14f"],
  ];
  return (
    <div
      className="wardrobe-studio"
      onKeyDown={(e) => {
        if (
          (e.ctrlKey || e.metaKey) &&
          e.key.toLowerCase() === "z" &&
          e.target.tagName !== "INPUT"
        ) {
          e.preventDefault();
          step(e.shiftKey);
        }
      }}
    >
      <section className="wardrobe-preview-card" aria-label="Outfit preview">
        <h3>{person?.name}&apos;s dressing room</h3>
        <WardrobePreview
          character={character}
          look={look}
          direction={direction}
          action={motion}
          zoom={zoom}
        />
        <div className="wardrobe-preview-controls">
          <label>
            Preview action
            <select
              value={motion}
              onChange={(e) => {
                setAction(e.target.value);
                setZoom(false);
              }}
            >
              {actions.map(([id, name]) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </select>
          </label>
          <label>
            View
            <select
              value={motion === "climb" ? 4 : direction}
              onChange={(e) => {
                const d = Number(e.target.value);
                setDirection(d);
                if (d === 0 || d === 4) setSide(d === 4 ? "back" : "front");
              }}
              disabled={motion === "climb"}
            >
              <option value={0}>Front</option>
              <option value={2}>Right</option>
              <option value={4}>Back</option>
              <option value={6}>Left</option>
            </select>
          </label>
          <button className="wardrobe-zoom" onClick={() => setZoom(!zoom)}>
            {zoom ? "Full view" : "Close-up"}
          </button>
        </div>
        <div className="wardrobe-use">
          <button className="wardrobe-wear" onClick={() => wear()}>
            Wear This Look
          </button>
          <button
            className="wardrobe-restore"
            aria-label="Restore Original Outfits"
            onClick={restore}
          >
            Restore<span> Original Outfits</span>
          </button>
        </div>
        <p role="status" className="wardrobe-status">
          {note}
        </p>
      </section>
      <section className="wardrobe-options" aria-label="Customize outfit">
        <div
          className="wardrobe-nav"
          role="group"
          aria-label="Wardrobe sections"
        >
          {["Design", "Draw", "Themes", "Saved"].map((id) => (
            <button
              key={id}
              aria-pressed={section === id}
              onClick={() => navigate(id)}
            >
              {id}
              {id === "Saved" ? " (" + slots.length + ")" : ""}
            </button>
          ))}
        </div>
        {section !== "Saved" && (
          <div className="wardrobe-designer-actions">
            <button onClick={() => step(false)} disabled={!past.length}>
              Undo
            </button>
            <button onClick={() => step(true)} disabled={!future.length}>
              Redo
            </button>
            <button
              onClick={() =>
                startNew({ ...randomLook(character), patch: look.patch })
              }
            >
              Shuffle
            </button>
            <button onClick={() => startNew({})}>New look</button>
          </div>
        )}
        {section === "Design" && (
          <>
            <Fields
              look={look}
              edit={edit}
              fields={[
                ["base", "Illustrated outfit", baseOptions(character)],
                ["pattern", "Pattern", patterns],
                ["top", "Shirt / top", tops],
                ["bottom", "Pants / skirt", bottoms],
              ]}
            />
            <div className="wardrobe-colors">
              {colorFields.map(([key, label, fallback]) => (
                <div className="wardrobe-dye" key={key}>
                  <label>
                    {label}
                    <input
                      type="color"
                      value={look[key] || fallback}
                      aria-label={label}
                      onChange={(e) => edit(key, e.target.value)}
                    />
                  </label>
                  {key !== "accentColor" && (
                    <button
                      aria-label={"Auto " + label.toLowerCase()}
                      disabled={!look[key]}
                      onClick={() => edit(key, null)}
                    >
                      Auto
                    </button>
                  )}
                </div>
              ))}
            </div>
            <Fields
              look={look}
              edit={edit}
              fields={[
                ["topStyle", "Top style", topStyles],
                ["bottomStyle", "Bottom style", bottomStyles],
                ["sleeves", "Sleeve style", sleeveStyles],
                ["collar", "Collar", collarStyles],
                ["motif", "Chest motif", motifs],
                ["accessory", "Accessory", accessories],
                ["hat", "Hat", hats],
                [
                  "hair",
                  "Hairstyle",
                  stylesFor(character).map((id) => ({
                    id,
                    name: hairstyles[id],
                  })),
                ],
                ["hairColor", "Hair color", hairColors],
              ]}
            />
          </>
        )}
        {section === "Draw" && (
          <PatchEditor
            patch={look.patch}
            side={side}
            setSide={face}
            onChange={(patch, group) => {
              face(side);
              change({ patch }, group);
            }}
          />
        )}
        {section === "Themes" && (
          <div className="wardrobe-themes">
            {themes.map((theme) => (
              <button
                key={theme.name}
                onClick={() => {
                  startNew({
                    ...presetLook(character, theme),
                    patch: look.patch,
                  });
                  navigate("Design");
                }}
              >
                <i
                  style={{
                    background:
                      "linear-gradient(145deg," +
                      tops[theme.top].color +
                      " 55%," +
                      bottoms[theme.bottom].color +
                      " 55%)",
                  }}
                />
                <span>
                  <strong>{theme.name}</strong>
                  <span>{theme.inspiration}</span>
                </span>
              </button>
            ))}
          </div>
        )}
        {section === "Saved" && (
          <SavedLooks
            character={character}
            closet={closet}
            load={load}
            remove={remove}
            wear={wear}
            borrow={borrow}
          />
        )}
        <div className="wardrobe-save-row">
          <input
            value={slotName}
            maxLength={32}
            onChange={(e) => setSlotName(e.target.value)}
            aria-label="Saved look name"
            placeholder="Name this look"
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.nativeEvent.isComposing) save();
            }}
          />
          <button onClick={() => save()}>
            {editingSlot ? "Update Look" : "Save Look"}
          </button>
          {editingSlot && <button onClick={() => save(true)}>Save copy</button>}
        </div>
      </section>
    </div>
  );
}
