# Coastal Portfolio roadmap

## Portfolio and résumé

The homepage, both design studies, desktop profile and island About room use the same career record. The résumé works in the browser, desktop and island. Its skill buttons show examples from past work while keeping the full job history visible. The one-page PDF is kept alongside the shared website data.

Mountain Medical is now the current role shown throughout the portfolio. Syracuse City ended December 24, 2026. Career-content changes are intentionally paused here. Add new Mountain Medical examples only after Masyn confirms the work, tools and outcomes. Use a fresh PDF when the history changes.

## Game Mode animation

On land, open **Choose character** and try **Double hop**, **Jump spin** or **Side flip**. All 15 appearances support these moves. Try them in **Open Wardrobe → Preview action** to check an outfit in motion. With the Airbender equipped, press **Q** in an open area to launch, bank through a circle and land. On a slow connection, the animation begins as soon as its artwork is ready. Walk away to cancel. If the files fail repeatedly or take more than 15 seconds, the island stays playable and you can try again.

When adding an action, test it with a cold cache, delayed artwork and a failed request. The actor should keep a visible pose through each change of sheet. Recheck the closest phone zoom and reduced motion. In [Sprite Studio](https://masynnay.com/world/sprites), pause and step through the launch, flight and landing frames.

Future ideas include matching footprints to wet sand, adding water ripples at the shoreline and letting players choose a wave or bow when they greet someone.

## Game Mode cards

Open **Inventory → Card Collection → Shop**. Choose a slot, collect free packs and use the tray to start a tear. A complete tear saves the five cards before the wrapper falls away. Finish the flips to see a recap. A partial tear leaves the pack sealed. The binder opens on owned cards when possible, with nine pockets per page, a set selector, favorites and a page jump. See [card collection controls](CardCollection.md) for shortcuts and save behavior.

## Game Mode wardrobe

Open **Choose character → Open Wardrobe** anywhere on the island, or use the cabinet in the Resume room. Design a look with clothing colors, details and accessories. In **Draw**, use separate 8×8 grids on the front and back of a top. The two sides share three inks. Use a stamp or paint by hand with a mouse, touch or the arrow keys and Space. A drag counts as one undo step. Fill, mirror, flip and rotate help with symmetrical designs.

**Wear This Look** equips the current design. **Save Look** keeps a named copy. Each explorer has eight slots in this browser. An occupied closet requires an explicit update or deletion. **Saved** shows outfit previews and lets you try clothes or reuse patches from another explorer. **Inventory → Save Backup** includes both equipped and named designs.

Browse **Tops**, **Bottoms**, **Details**, **Hair**, **Gear** and **Base**. Drag the preview to turn, compare the design with the equipped outfit, or cycle through daylight, sunset and moonlight. The preview lighting never changes saved dye colors. Use **Lock for shuffle** to keep a category unchanged. Shuffling always preserves the illustrated base and both patches. Choose **Coordinated colors** to change the top, bottom and trim together. Individual hats and accessories have their own dyes.

**Top texture** and **Bottom texture** add knit, twill, corduroy, herringbone or quilting to the existing fabric. **View → Turntable** shows all eight angles for directional actions. Pause, use the frame slider or switch to half or quarter speed to inspect a seam. Reduced motion starts playback paused.

The original character frames determine the shape of each garment. Long hair can cover a back design, and edge-on views hide patches. The everyday outfits use color ranges sampled from the illustrations. Alternate costumes use a general clothing mask. If new art changes a palette, compare its neck, waist, hands and hair in the fitting room and on the island before release.

## Next release

| Priority | Visitor experience                                                                                        | How to verify it                                                                                                                                   |
| -------- | --------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1        | Share a specific example, such as PowerShell automation, with a link that opens the résumé at that skill. | Open a copied link in a new tab, switch skills, then use Back. An unknown skill should show the full résumé.                                       |
| 2        | Read a short case study about Fire Station 32 or the BIOS rollout from the matching skill or project.     | Each story identifies the problem, Masyn’s contribution and a verified outcome. Omit internal diagrams, credentials and identifying staff details. |
| 3        | Choose a guided island visit through About, Skills, Portfolio and Resume from the welcome screen.         | Keyboard and touch visitors can skip a stop, leave the tour, and return to free exploration without losing inventory or progress.                  |

## Future experiments

- Try custom binder covers, handwritten divider labels and an optional showcase spread. Reference printing IDs so rearranging a showcase never changes card ownership.
- Add a close-up view of the machine's last delivery and a choice of locally illustrated foil sleeves.
- Add artist-painted garment masks for individual costumes. Check each action against saved designs and the existing dye palette.
- Try a downloadable outfit card with a front and rear preview. Include only the outfit and its name, so sharing a design never requires handing over an island backup.
- Award optional stamp designs for visiting island landmarks. Keep every drawing tool available from the start.
- Let visitors collect project stamps and make a local postcard with the public links from their tour. Include an accessible text version and keep personal game saves out of the export.
- Offer a short hiring-manager view with two verified examples, the one-page download and a route back to the full portfolio. Measure success by keyboard steps and time to reach the PDF.
- Check the rendered résumé against the PDF on each update. Compare employer order, dates, links and page count, and flag differences before deployment.

## Regression checks

Draw different front and back patches, undo a drag, equip the look, then switch characters and reload. Borrow a patch without changing the source. Confirm a full closet keeps its oldest entry. Round-trip an island backup and compare the drawings and ink colors. Repeat the grid and save flow at phone width.

Run the full React suite, formatting, lint and production build. Verify the downloaded PDF, phone layout, reduced motion, keyboard skill selection, desktop profile and both island rooms. Check that the archived portfolio leads back to the live résumé.
