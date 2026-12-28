import { useState } from "react";
import { packs } from "./CardCatalog";
import { collectPack, PACK_LIMIT, useCardCollection } from "./CardCollection";
import { PackArtwork } from "./TearPack";
import { CardApp, useCardSwipe } from "./CardApp";

const codes = ["A1", "A2", "A3", "B1", "B2", "B3"];
export default function VendingMachine({ onInventory, onBack }) {
  const state = useCardCollection(),
    [search, setSearch] = useState(""),
    [selection, select] = useState(0),
    [vend, setVend] = useState(null),
    [error, setError] = useState("");
  const matches = packs.filter((p) =>
    p.name.toLowerCase().includes(search.trim().toLowerCase()),
  );
  const pack = matches[selection],
    owned = state.packs[pack?.id] || 0;
  const shelf = Math.floor(selection / 6),
    count = Math.ceil(matches.length / 6);
  function pick(i) {
    select(i);
    setError("");
    setVend(null);
  }
  function step(direction) {
    if (matches.length)
      pick((selection + direction + matches.length) % matches.length);
  }
  function turn(direction) {
    if (count > 1) pick(((shelf + direction + count) % count) * 6);
  }
  const swipe = useCardSwipe(turn, true);
  function dispense(qty) {
    if (!collectPack(pack.id, qty)) {
      setError("Couldn’t save this pack. Check storage and try again.");
      return;
    }
    setError("");
    setVend({ qty, number: (vend?.number || 0) + 1 });
  }
  return (
    <CardApp
      active="shop"
      state={state}
      onBack={onBack}
      onNavigate={(id) => id !== "shop" && onInventory(id)}
    >
      <div className="card-set-search">
        <input
          type="search"
          aria-label="Search expansion name"
          placeholder="Search sets…"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            pick(0);
          }}
        />
        <select
          aria-label="Choose expansion"
          disabled={!pack}
          value={pack?.id || ""}
          onChange={(e) =>
            pick(matches.findIndex((p) => p.id === e.target.value))
          }
        >
          {matches.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </div>
      {!pack ? (
        <div className="card-empty">
          <p role="status">No collections found.</p>
          <button
            onClick={() => {
              setSearch("");
              pick(0);
            }}
          >
            Show all sets
          </button>
        </div>
      ) : (
        <section
          className="card-shop-feature"
          aria-label="Pack vending machine"
        >
          <div className="vend-marquee">
            <span>✦</span> Coastal Card Club <span>✦</span>
          </div>
          <div className="vend-glass" {...swipe}>
            {codes.map((code, i) => {
              const item = matches[shelf * 6 + i],
                active = pack === item;
              return item ? (
                <button
                  type="button"
                  key={item.id}
                  className="vend-slot"
                  aria-label={code + " · " + item.name}
                  aria-pressed={active}
                  onClick={() => {
                    if (!active) pick(shelf * 6 + i);
                  }}
                >
                  <PackArtwork pack={item} />
                  <i
                    key={active && vend ? vend.number : 0}
                    className={active && vend ? "coil turning" : "coil"}
                  />
                  <span>
                    <b>{code}</b>
                    {item.name}
                  </span>
                  {active && vend && (
                    <div
                      key={"drop" + vend.number}
                      className="vend-drop"
                      aria-hidden="true"
                    >
                      <PackArtwork pack={item} />
                    </div>
                  )}
                </button>
              ) : (
                <div key={code} className="vend-slot vacant">
                  <i className="coil" />
                  <span>{code} · Empty</span>
                </div>
              );
            })}
          </div>
          <div className="card-shop-details">
            <div className="vend-display">
              <small>{codes[selection % 6]} · FREE · 5 CARDS</small>
              <h3>{pack.name}</h3>
              <span>
                {pack.cards.length} printings · {owned} in bag
              </span>
            </div>
            <div className="card-page-controls">
              <button
                onClick={() => step(-1)}
                disabled={matches.length === 1}
                aria-label="Previous collection"
              >
                ‹
              </button>
              <span>
                {selection + 1} / {matches.length}
              </span>
              <button
                onClick={() => step(1)}
                disabled={matches.length === 1}
                aria-label="Next collection"
              >
                ›
              </button>
            </div>
            <div className="vend-keys">
              <button
                className="world-primary"
                disabled={owned >= PACK_LIMIT}
                onClick={() => dispense(1)}
              >
                Collect Pack
              </button>
              <button
                disabled={owned + 10 > PACK_LIMIT}
                onClick={() => dispense(10)}
              >
                Collect 10 Packs
              </button>
            </div>
            <div className="vend-vents" aria-hidden="true" />
          </div>
          <div className="vend-tray" role="status">
            {error ||
              (vend ? (
                <button
                  key={vend.number}
                  onClick={() =>
                    state.pending
                      ? onInventory("packs")
                      : onInventory("packs", pack.id)
                  }
                >
                  <PackArtwork pack={pack} />
                  <span>
                    {vend.qty} added to bag ·{" "}
                    {state.pending ? "Resume open pack" : "Tear one now"} →
                  </span>
                </button>
              ) : owned >= PACK_LIMIT ? (
                "Pack bag full for this set"
              ) : owned + 10 > PACK_LIMIT ? (
                "Fewer than ten spaces left"
              ) : (
                "Pick a slot, then collect"
              ))}
          </div>
          <div className="card-page-controls vend-shelves">
            <button
              aria-label="Previous shelf"
              disabled={count <= 1}
              onClick={() => turn(-1)}
            >
              ←
            </button>
            <span>
              Shelf {shelf + 1} / {count}
            </span>
            <button
              aria-label="Next shelf"
              disabled={count <= 1}
              onClick={() => turn(1)}
            >
              →
            </button>
          </div>
        </section>
      )}
    </CardApp>
  );
}
