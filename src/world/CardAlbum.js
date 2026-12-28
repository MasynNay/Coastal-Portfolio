import { useFavorites } from "./CollectionPreferences";
import { useState, useRef, useEffect, useMemo } from "react";
import {
  packs,
  cardCatalog,
  cardsById,
  checklistProgress,
} from "./CardCatalog";

import { useCardSwipe } from "./CardApp";

const tiers = [
  "Common",
  "Uncommon",
  "Rare",
  "EX",
  "V",
  "VSTAR",
  "VMAX",
  "Illustration Rare",
  "Shiny",
  "Secret Rare",
  "SIR",
];
const setChoices = packs.map(({ id, name, cards }) => ({
  id,
  name,
  total: cards.length,
}));
const mobileQuery = "(max-width: 700px)";
function usePageSize() {
  const [single, setSingle] = useState(
    () => !!window.matchMedia?.(mobileQuery)?.matches,
  );
  useEffect(() => {
    const media = window.matchMedia?.(mobileQuery);
    const resize = () => setSingle(media.matches);
    media?.addEventListener?.("change", resize);
    return () => media?.removeEventListener?.("change", resize);
  }, []);
  return single ? 9 : 18;
}
// The binder shows one entry per printing. Duplicate quantities and reverse
// foils share completion; old keepsakes remain in their own collection.
export default function CardAlbum({ cards, renderCard }) {
  const [set, setSet] = useState("All"),
    [show, setShow] = useState(() =>
      Object.values(cards).some((c) => cardsById[c.id]) ? "Owned" : "All",
    ),
    [rarity, setRarity] = useState("All"),
    [search, setSearch] = useState(""),
    [selected, setSelected] = useState(null),
    [anchor, setAnchor] = useState(0),
    [direction, setDirection] = useState(1),
    [favoritesOnly, setFavoritesOnly] = useState(false),
    [sort, setSort] = useState("Checklist");
  const { favorites, toggle } = useFavorites("cards");
  const detail = useRef(null),
    returnTo = useRef(null),
    binder = useRef(null),
    savedScroll = useRef(0);
  const pageSize = usePageSize();
  const progress = useMemo(() => checklistProgress(cards, set), [cards, set]);
  const { owned, counts, archive } = useMemo(() => {
    const owned = new Map(),
      counts = {},
      archive = [];
    for (const card of Object.values(cards)) {
      const old = owned.get(card.id);
      if (!old) {
        if (!cardsById[card.id]) archive.push(card);
        else counts[card.setId] = (counts[card.setId] || 0) + 1;
      }
      owned.set(card.id, {
        ...card,
        quantity: (old?.quantity || 0) + card.quantity,
      });
    }
    return { owned, counts, archive };
  }, [cards]);
  const options = useMemo(
    () =>
      setChoices.map(({ id, name, total }) => (
        <option key={id} value={id}>
          {name} · {counts[id] || 0}/{total}
        </option>
      )),
    [counts],
  );
  const visible = useMemo(() => {
    const query = search.trim().toLowerCase(),
      stars = new Set(favorites);
    const list = (set === "Archive" ? archive : cardCatalog).filter(
      (c) =>
        (set === "All" || set === "Archive" || c.setId === set) &&
        (show === "All" || owned.has(c.id) === (show === "Owned")) &&
        (rarity === "All" || (c.tier || c.rarity) === rarity) &&
        (!query ||
          c.name.toLowerCase().includes(query) ||
          String(c.number) === query.replace(/^#/, "")) &&
        (!favoritesOnly || stars.has(c.id)),
    );
    if (sort === "Name") list.sort((a, b) => a.name.localeCompare(b.name));
    if (sort === "Rarity")
      list.sort((a, b) => tiers.indexOf(b.tier) - tiers.indexOf(a.tier));
    return list;
  }, [
    archive,
    set,
    owned,
    show,
    rarity,
    search,
    favoritesOnly,
    favorites,
    sort,
  ]);
  const index = selected ? visible.findIndex((c) => c.id === selected) : -1,
    inspected = visible[index];
  const pageCount = Math.max(1, Math.ceil(visible.length / pageSize)),
    page = Math.min(pageCount - 1, Math.floor(anchor / pageSize));
  function jump(n) {
    const next = Math.min(pageCount - 1, Math.max(0, n));
    if (page === next) return;
    setDirection(next > page ? 1 : -1);
    setAnchor(next * pageSize);
  }
  function turn(step) {
    if (!visible.length) return;
    const i = (index + step + visible.length) % visible.length;
    returnTo.current = visible[i].id;
    setAnchor(i);
    setSelected(visible[i].id);
  }
  const swipe = useCardSwipe(turn),
    flip = useCardSwipe((step) => jump(page + step), true);
  useEffect(() => {
    if (selected && !inspected) setSelected(null);
  }, [selected, inspected]);
  // Inspection is a separate screen, not another block above the full grid.
  // Restore keyboard focus to the chosen slot when returning to the binder.
  useEffect(() => {
    if (selected) detail.current?.focus({ preventScroll: true });
    else if (binder.current) {
      const slot = [...binder.current.querySelectorAll("[data-card-id]")].find(
        (node) => node.dataset.cardId === returnTo.current,
      );
      const scroller = binder.current.closest(".card-app-main");
      if (scroller) scroller.scrollTop = savedScroll.current;
      slot?.focus({ preventScroll: true });
    }
  }, [selected]);
  if (inspected)
    return (
      <div
        className="card-inspection-screen"
        ref={detail}
        tabIndex={-1}
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            e.preventDefault();
            e.stopPropagation();
            setSelected(null);
          }
          if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
            e.preventDefault();
            e.stopPropagation();
            turn(e.key === "ArrowLeft" ? -1 : 1);
          }
        }}
      >
        <button
          className="card-inventory-link"
          onClick={() => setSelected(null)}
        >
          ← Back to Binder
        </button>
        {owned.has(inspected.id) && (
          <button
            className="card-favorite"
            aria-pressed={favorites.includes(inspected.id)}
            onClick={() => toggle(inspected.id)}
          >
            {favorites.includes(inspected.id) ? "★ Favorite" : "☆ Add Favorite"}
          </button>
        )}
        <div className="album-inspection" {...swipe}>
          {owned.has(inspected.id) ? (
            renderCard(owned.get(inspected.id), true)
          ) : (
            <div className="missing-card-detail">
              <span aria-hidden="true">◇</span>
              <h3>{inspected.name}</h3>
              <p>
                #{inspected.number} · {inspected.tier} · {inspected.pack}
              </p>
              <p>
                Not collected yet. Find this printing in {inspected.pack} packs.
              </p>
            </div>
          )}
        </div>
        <div className="card-page-controls">
          <button onClick={() => turn(-1)} aria-label="Previous card">
            ←
          </button>
          <span>
            {index + 1} / {visible.length}
          </span>
          <button onClick={() => turn(1)} aria-label="Next card">
            →
          </button>
        </div>
        <p className="card-gesture-hint">Swipe or use the arrows to browse</p>
      </div>
    );
  return (
    <div
      className="card-album"
      ref={binder}
      onKeyDown={(e) => {
        if (
          e.target.closest("input,select") ||
          !["ArrowLeft", "ArrowRight"].includes(e.key)
        )
          return;
        e.preventDefault();
        e.stopPropagation();
        jump(page + (e.key === "ArrowRight" ? 1 : -1));
      }}
    >
      <div className="binder-bar">
        <div className="album-progress">
          <strong>
            {set === "Archive"
              ? "Earlier Keepsakes"
              : `${progress.found} / ${progress.total} Collected`}
          </strong>
          {set !== "Archive" && (
            <progress
              aria-label="Card checklist completion"
              value={progress.found}
              max={progress.total}
            />
          )}
        </div>
        <input
          type="search"
          aria-label="Find a Card"
          placeholder="Name or #…"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setAnchor(0);
          }}
        />
        <div className="album-view-controls" aria-label="Checklist visibility">
          {[
            ["Owned", "My Cards"],
            ["All", "Full Checklist"],
            ["Missing", "Missing Cards"],
          ].map(([id, label]) => (
            <button
              key={id}
              aria-pressed={show === id && !favoritesOnly}
              onClick={() => {
                setShow(id);
                setFavoritesOnly(false);
                setAnchor(0);
              }}
            >
              {label}
            </button>
          ))}
          <button
            aria-pressed={favoritesOnly}
            onClick={() => {
              setFavoritesOnly(!favoritesOnly);
              setShow("Owned");
              setAnchor(0);
            }}
          >
            Favorites Only
          </button>
        </div>
      </div>
      <div className="album-filters">
        <select
          aria-label="Collection"
          value={set}
          onChange={(e) => {
            setSet(e.target.value);
            setAnchor(0);
          }}
        >
          <option value="All">All Collections</option>
          {options}
          <option value="Archive">Earlier Keepsakes</option>
        </select>
        <select
          aria-label="Rarity"
          value={rarity}
          onChange={(e) => {
            setRarity(e.target.value);
            setAnchor(0);
          }}
        >
          <option value="All">All rarities</option>
          {tiers.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
        <select
          aria-label="Sort By"
          value={sort}
          onChange={(e) => {
            setSort(e.target.value);
            setAnchor(0);
          }}
        >
          <option>Checklist</option>
          <option>Name</option>
          <option>Rarity</option>
        </select>
      </div>
      <div className="binder-book" data-single={pageSize === 9} {...flip}>
        <div className="binder-spine" aria-hidden="true">
          <i />
          <i />
          <i />
        </div>
        {Array.from({ length: pageSize / 9 }, (_, side) => {
          const first = page * pageSize + side * 9;
          return (
            <div
              className="binder-sheet"
              key={first}
              data-turn={
                direction === 1 ? side === pageSize / 9 - 1 : side === 0
              }
              data-back={direction < 0}
              aria-label={"Page " + (first / 9 + 1)}
            >
              <div className="card-album-grid">
                {Array.from({ length: 9 }, (_, i) => {
                  const c = visible[first + i];
                  if (!c)
                    return (
                      <div
                        className="sleeve-empty"
                        key={i}
                        aria-hidden="true"
                      />
                    );
                  const copy = owned.get(c.id),
                    star = favorites.includes(c.id);
                  return (
                    <button
                      key={c.id}
                      data-card-id={c.id}
                      className={copy ? "owned-card-slot" : "missing-card-slot"}
                      aria-label={`${c.name}, ${c.pack} #${c.number}, ${copy ? "owned ×" + copy.quantity : "missing"}${star ? ", favorite" : ""}`}
                      onClick={(e) => {
                        savedScroll.current =
                          e.currentTarget.closest(".card-app-main")
                            ?.scrollTop || 0;
                        returnTo.current = c.id;
                        setAnchor(first + i);
                        setSelected(c.id);
                      }}
                    >
                      {copy ? (
                        <>
                          {renderCard(copy, false)}
                          {copy.quantity > 1 && (
                            <b className="quantity">×{copy.quantity}</b>
                          )}
                          {star && <b className="binder-star">★</b>}
                        </>
                      ) : (
                        <span>
                          <small>#{c.number}</small>
                          <strong>{c.name}</strong>
                          <small>{c.tier || c.rarity}</small>
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
        {!visible.length && (
          <div className="sleeve-note" role="status">
            {favoritesOnly
              ? "Star a card to keep it here."
              : show === "Owned" && !owned.size
                ? "Your first pull goes here."
                : "No matching cards."}
            <button
              onClick={() => {
                setShow("All");
                setFavoritesOnly(false);
                setRarity("All");
                setSet("All");
                setSearch("");
                setAnchor(0);
              }}
            >
              Show checklist
            </button>
          </div>
        )}
      </div>
      <div className="card-page-controls binder-pages">
        <button
          aria-label="Previous page"
          disabled={!page}
          onClick={() => jump(page - 1)}
        >
          ←
        </button>
        <label>
          {pageSize === 9 ? "Page" : "Spread"}{" "}
          <input
            key={page + "-" + pageCount}
            aria-label="Jump to page"
            type="number"
            min="1"
            max={pageCount}
            defaultValue={page + 1}
            onKeyDown={(e) => {
              if (e.key === "Enter") e.currentTarget.blur();
            }}
            onBlur={(e) => {
              const n = e.target.valueAsNumber;
              if (Number.isInteger(n) && n > 0) jump(n - 1);
              e.target.value = page + 1;
            }}
          />{" "}
          / {pageCount}
        </label>
        <span aria-live="polite">
          {visible.length} {show === "Missing" ? "missing " : ""}cards
        </span>
        <button
          aria-label="Next page"
          disabled={page === pageCount - 1}
          onClick={() => jump(page + 1)}
        >
          →
        </button>
      </div>
    </div>
  );
}
