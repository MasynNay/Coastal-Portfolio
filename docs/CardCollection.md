# Island card collection

The vending machine dispenses free sealed packs, one or ten at a time. Packs live in Inventory → Card Collection; dragging across the seal consumes one pack, while Quick Open and Open 10 Packs reveal five or fifty cards together. Rewards are saved before the reveal begins. Closing midway never awards them twice.

The English physical TCG catalog contains 202 collections and 21,432 provider-indexed printings, including promotional sets. Digital-only Pokémon TCG Pocket sets are excluded. The six original collections retain their save identifiers. Every entry has a scan address; one Japanese-exclusive original (Lt. Yoshida) is annotated rather than falsely represented as an English printing. Ambiguous deck variants are likewise labeled.

`src/world/OfficialCards.json` contains compact provider metadata; the original `TradingCards.json` preserves legacy rarity and foil details. Refresh the snapshot by running `node scripts/ImportOfficialCards.cjs` with network access. Metadata and available card scans come from [TCGdex](https://tcgdex.dev/); Pokémon artwork belongs to its respective creators. The local wrappers use original coastal scenes, foil highlights and colored crimping. No catalog request is needed while opening a pack.

`CardArtworkFallbacks.json` restores the 1,622 entries missing a TCGdex scan. `CardScanAlternates.json` adds compact independent scan addresses for the other entries. The sources are the archived [Pokémon TCG Data](https://github.com/PokemonTCG/pokemon-tcg-data) metadata, [TCGCSV](https://tcgcsv.com/) public product listings and the associated image hosts. `CardArtworkVerified.json` supplies checked replacements from [TCG Collector](https://www.tcgcollector.com/) and [PkmnList](https://pkmnlist.com/) for dead links. `CardArtworkOverrides.json` records individually matched special printings. To refresh automated matches, run `scripts/RestoreCardArtwork.cjs` with the public metadata ZIP and TCGCSV group JSON; `--all-primary` refreshes the alternate map. The optional `scripts/VerifyCardArtwork.cjs` checks image availability without opening packs, and `--primary-alternates` audits the secondary map. All official artwork remains the property of its respective rights holders.

The November 28, 2026 audit checked all 21,432 preferred thumbnail URLs. Older nonresponding addresses were replaced with verified card scans, including the final Aquapolis Aipom and EX Hidden Legends Groudon. External providers remain independently hosted, so a future network outage can still affect delivery; the viewer retries across sources and sizes rather than relying on a single image server.

Each island pack prefers four regular printings and a rare/chase slot. Possible chase families include EX, V, VMAX, VSTAR, illustration rare, special illustration rare (SIR), secret rare, and shiny printings. Availability varies by set. These are custom island odds, not retail pack probabilities. Different species are preferred; tiny promotional checklists may require repeated cards to fill a pack of five.

The binder counts distinct printing IDs toward completion. Duplicate quantities and reverse-holo variants do not inflate that progress. The Full Checklist, My Cards, and Missing Cards controls can be combined with set and rarity filters. Original character-style cards remain in Earlier Keepsakes. Existing quantities, unopened packs, and unfinished reveals keep using the same device save.

- `CardCatalog.js` handles pack pools, draw rules, image lookup, and completion counts.
- `CardCollection.js` owns saved quantities and atomic pack opening.
- `TearPack.js` supplies shared foil wrappers and pointer/keyboard seal interaction.
- `CardAlbum.js` supplies the owned/missing checklist and card inspection.
- `VendingMachine.js` handles set browsing and pickup.
- `CardPacks.js` handles the bag, reveal, five-card recap and full-card presentation.
- `LegacyCards.js` keeps earlier saves readable without mixing those old prints into the new checklist.

The top card loads face down so its image can arrive before the flip. Only the current binder spread requests thumbnails. If a scan request fails, the viewer tries the alternate provider and resolution. If all available sources are temporarily unreachable, it shows a readable name and printing description; the saved card is retained.

## Phone and tablet layout

The collection opens as a full-screen card app below 900px, with separate Shop, Packs, and Binder tabs. Desktop uses the same navigation inside the world window. Only the content scrolls; the navigation stays visible and respects device safe areas.

Select one of six labeled slots in the machine. Swipe across the glass or use the shelf arrows to move by six. The arrows below the set display move one slot at a time. Search narrows both the visible slots and the jump list. The collection button adds sealed packs to the bag immediately. The pickup tray offers a shortcut to tear one or to resume a saved opening.

The binder opens on owned cards when available. It shows two nine-pocket sleeves on larger screens and one at phone width. Swipe, press the arrow keys with a slot focused, or enter a spread or page number and press Enter. Search by name or exact card number, then narrow the list by set, rarity or ownership. Open a slot to inspect it. Escape returns to the last inspected pocket even after browsing into another spread.

Pack opening still uses the original atomic save transaction. Leaving a reveal returns to a resumable pack; browsing the binder or shop cannot consume it twice. A horizontal swipe turns/replaces a revealed card, while vertical gestures remain scrolling and taps remain taps.

- `CardApp.js` shares the persistent navigation and horizontal gesture handling.
- `CardApp.css` scopes the app layout to card dialogs, without changing other room panels.
