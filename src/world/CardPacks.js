import { islandSound } from "./IslandAudio";
import { useEffect, useState } from "react";
import {
  packs,
  cardArt,
  cardArtSources,
  cardsById,
  isChase,
} from "./CardCatalog";
import {
  useCardCollection,
  ripOwnedPack,
  ripOwnedPacks,
  revealCard,
  nextCard,
  finishPack,
} from "./CardCollection";
import TearPack, { PackArtwork } from "./TearPack";
import CardAlbum from "./CardAlbum";
import { CardApp, useCardSwipe } from "./CardApp";
import "./CardPacks.css";
export { packs, openPack } from "./CardCatalog";

export function PokemonCard({ card, quantity, large = false }) {
  const [sourceIndex, setSourceIndex] = useState(0);
  useEffect(() => setSourceIndex(0), [card.id, large]);
  const sources = cardArtSources(card, large);
  if (cardsById[card.id])
    return (
      <figure
        className={`tcg-card ${large ? "is-large" : ""} ${card.holo || card.variant !== "Regular" ? "is-foil" : ""} ${isChase(card) ? "is-chase" : ""} tier-${card.tier.toLowerCase().replaceAll(" ", "-")}`}
      >
        <div className="tcg-card-face">
          {!sources[sourceIndex] ? (
            <div className="card-art-unavailable">
              <strong>{card.name}</strong>
              <span>
                {card.tier} · #{card.number}
              </span>
              <small>Artwork is temporarily unavailable</small>
            </div>
          ) : (
            <img
              draggable={false}
              src={sources[sourceIndex]}
              alt={`${card.name}, ${card.rarity}, ${card.pack} #${card.number}`}
              loading={large ? "eager" : "lazy"}
              onError={() => setSourceIndex((i) => i + 1)}
            />
          )}
          <span className="card-foil" aria-hidden="true" />
          {isChase(card) && (
            <span className="chase-glimmer" aria-hidden="true" />
          )}
        </div>
        <figcaption>
          <strong>{card.name}</strong>
          <span className="printing-tier">
            {card.tier}
            {card.variant === "Reverse Holo" ? " · Reverse Holo" : ""}
          </span>
          <small>
            #{card.number} · {card.pack}
            {quantity ? ` · ×${quantity}` : ""}
          </small>
          {card.artworkNote && <small>{card.artworkNote}</small>}
        </figcaption>
      </figure>
    );
  return (
    <div
      className={`island-card ${large ? "is-large" : ""} ${card.variant === "Shiny" ? "is-shiny" : ""} rarity-${card.rarity.replaceAll(" ", "-").toLowerCase()}`}
    >
      <div className="card-topline">
        <strong>{card.name}</strong>
        <span>{card.variant === "Shiny" ? "✦ SHINY" : "POKÉMON"}</span>
      </div>
      <div className="card-illustration">
        <div className="card-halo" />
        <img
          draggable={false}
          src={cardArt(card, true)}
          onError={(e) => {
            if (e.currentTarget.src.includes("official-artwork"))
              e.currentTarget.src = cardArt(card);
          }}
          alt={`${card.variant === "Shiny" ? "Shiny " : ""}${card.name}`}
          loading="lazy"
        />
        {card.variant === "Shiny" && (
          <span className="card-sparkles" aria-hidden="true">
            ✦ ⋆ ✧
          </span>
        )}
      </div>
      <span className="card-rarity">{card.rarity}</span>
      <p>{card.pack}</p>
      <footer>
        <span>ISLAND KEEPSAKE</span>
        {quantity && <strong>×{quantity}</strong>}
      </footer>
    </div>
  );
}
export { default } from "./VendingMachine";
// Browsing the binder or bag does not discard a saved reveal. Resume takes the
// visitor back to the exact card they left, using the existing atomic save flow.
export function CardCollection({
  onBack,
  onShop,
  initialTab = "packs",
  initialPack,
}) {
  const state = useCardCollection(),
    [tab, setTab] = useState(initialTab),
    [opening, setOpening] = useState(
      !state.pending && state.packs[initialPack] ? initialPack : null,
    ),
    [recap, setRecap] = useState(null),
    [revealing, setRevealing] = useState(
      !!state.pending && initialTab === "packs",
    );
  const pending = state.pending;
  const results = pending ? pending.quick && pending.cards : recap;
  const pack = packs.find((p) => p.id === (pending?.setId || opening));
  const advance = () => {
    if (!pending) return;
    if (pending.flipped) {
      if (pending.index === pending.cards.length - 1) setRecap(pending.cards);
      nextCard();
    } else {
      revealCard();
      islandSound(isChase(pending.cards[pending.index]) ? "rare" : "reveal");
    }
  };
  const swipe = useCardSwipe((direction) => {
    if (direction === 1 && pending) advance();
  });
  function navigate(next) {
    setRecap(null);
    setOpening(null);
    setRevealing(false);
    if (next === "shop") onShop();
    else setTab(next);
  }
  function fastOpen(id, quantity) {
    if (ripOwnedPacks(id, quantity)) {
      islandSound("tear");
      setOpening(null);
      setRevealing(true);
    }
  }
  const current = pending?.cards[pending.index];
  return (
    <CardApp active={tab} state={state} onBack={onBack} onNavigate={navigate}>
      {tab === "album" ? (
        <CardAlbum
          cards={state.cards}
          renderCard={(card, large) => (
            <PokemonCard card={card} quantity={card.quantity} large={large} />
          )}
        />
      ) : revealing && results ? (
        <section className="quick-reveal" aria-label="Pack opening results">
          <h3>{results.length} Cards Revealed</h3>
          <p>
            {results.filter((c) => c.firstDiscovery).length} new printings ·{" "}
            {results.filter(isChase).length} chase cards
          </p>
          <div className="quick-card-grid">
            {results.map((card, i) => (
              <div
                key={`${card.id}-${i}`}
                style={{ "--reveal-delay": `${Math.min(i, 12) * 45}ms` }}
              >
                <PokemonCard card={card} />
                {card.firstDiscovery && (
                  <span className="discovery-badge">New!</span>
                )}
              </div>
            ))}
          </div>
          <div className="card-reveal-actions">
            <button
              className="world-primary"
              onClick={() => {
                if (pending) finishPack();
                setRecap(null);
                setRevealing(false);
                setTab("album");
              }}
            >
              View Binder
            </button>
            <button
              onClick={() => {
                if (pending) finishPack();
                setRecap(null);
                setRevealing(false);
              }}
            >
              Open More Packs
            </button>
          </div>
        </section>
      ) : pending && revealing ? (
        <div className="pack-reveal-stage">
          <button
            className="card-inventory-link"
            onClick={() => setRevealing(false)}
          >
            ← Back to Packs
          </button>
          <div className="opening-meter" aria-live="polite">
            {pack?.name} · Card {pending.index + 1} of {pending.cards.length}
            <div aria-hidden="true">
              {pending.cards.map((_, i) => (
                <i key={i} data-lit={i <= pending.index} />
              ))}
            </div>
          </div>
          <div className="reveal-stack">
            {pending.cards.slice(pending.index + 1).map((_, i) => (
              <i key={i} aria-hidden="true" style={{ "--depth": i + 1 }} />
            ))}
            <button
              key={pending.index}
              data-rare={isChase(current)}
              className={`reveal-card-button ${pending.flipped ? "is-flipped" : ""}`}
              {...swipe}
              onClick={advance}
              aria-label={
                pending.flipped
                  ? `Next card after ${current.name}`
                  : "Turn over this card"
              }
            >
              <span className="island-card-back">
                <span>COASTAL</span>
                <i>✧</i>
                <span>CARD CLUB</span>
              </span>
              <div className="reveal-face" aria-hidden={!pending.flipped}>
                <PokemonCard card={current} large />
              </div>
            </button>
          </div>
          <div className="reveal-title" aria-live="polite">
            {pending.flipped ? (
              <>
                <strong>{current.name}</strong> · {current.tier} · #
                {current.number}
                {current.firstDiscovery && (
                  <span
                    className="discovery-badge"
                    data-rare={isChase(current)}
                  >
                    New to Your Binder!
                  </span>
                )}
              </>
            ) : (
              "Tap to turn over"
            )}
          </div>
          <div className="card-reveal-actions">
            <button className="world-primary" onClick={advance}>
              {pending.flipped
                ? pending.index === pending.cards.length - 1
                  ? "Finish Pack"
                  : "Next Card"
                : "Reveal Card"}
            </button>
            <button
              onClick={() => {
                finishPack();
                setOpening(null);
                setRevealing(false);
                setTab("album");
              }}
            >
              Save All to Binder
            </button>
          </div>
          <p className="card-gesture-hint">
            Tap the card or swipe left to continue.
          </p>
        </div>
      ) : opening && pack ? (
        <>
          <button
            className="card-inventory-link"
            onClick={() => setOpening(null)}
          >
            ← Back to Packs
          </button>
          <TearPack
            key={opening}
            pack={pack}
            onRip={() => {
              if (!ripOwnedPack(opening)) return false;
              islandSound("tear");
              return true;
            }}
            onReveal={() => {
              setOpening(null);
              setRevealing(true);
            }}
          />
        </>
      ) : (
        <div className="card-bag">
          <h3>Your Unopened Packs</h3>
          {pending && (
            <button
              className="card-resume world-primary"
              onClick={() => setRevealing(true)}
            >
              Resume Open Pack ·{" "}
              {pending.quick
                ? `${pending.cards.length} cards`
                : `Card ${pending.index + 1} of 5`}
            </button>
          )}
          <div className="pack-bag-grid">
            {packs
              .filter((p) => state.packs[p.id] > 0)
              .map((p) => (
                <article key={p.id} className="pack-bag-item">
                  <button disabled={!!pending} onClick={() => setOpening(p.id)}>
                    <PackArtwork pack={p} />
                    <strong>{p.name}</strong>
                    <span>Open Pack · ×{state.packs[p.id]}</span>
                  </button>
                  <button
                    disabled={!!pending}
                    onClick={() => fastOpen(p.id, 1)}
                  >
                    Quick Open
                  </button>
                  <button
                    disabled={!!pending || state.packs[p.id] < 10}
                    onClick={() => fastOpen(p.id, 10)}
                  >
                    Open 10 Packs
                  </button>
                </article>
              ))}
          </div>
          {!Object.values(state.packs).some((n) => n > 0) && (
            <div className="card-empty">
              <div className="pack-sample" aria-hidden="true">
                {[packs[1], packs[0], packs[2]].map((p) => (
                  <PackArtwork key={p.id} pack={p} />
                ))}
              </div>
              <p>Your next pack is waiting at the shop.</p>
              <button onClick={onShop}>Browse Collections</button>
            </div>
          )}
          {pending && <p>Finish your open pack before opening another.</p>}
          <details className="card-save-info">
            <summary>About Your Collection</summary>
            <p>
              Saved on this device, including unfinished reveals. Free packs use
              custom odds and the English physical expansion catalog, not retail
              booster odds. Card artwork and catalog: TCGdex / The Pokémon
              Company.
            </p>
          </details>
        </div>
      )}
    </CardApp>
  );
}
