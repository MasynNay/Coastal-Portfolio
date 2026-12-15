# Sprite maintenance

`src/world/Appearances.json` is the shared identity/costume list for the character picker, hero routines and artwork exporters. `People.json` records the selected sources. New source drawings and portable prompts live in `source-assets/people/`; complete drawings remain intact during export.

## Movement and activities

All fifteen published appearances have separate walking and running cycles in eight directions, plus a reserved idle frame. `BuildPeople.py` publishes a 128 × 144 canvas, 96-pixel body scale and a common origin. Five source views provide south, southwest, west, northwest and north. Opposite views are reflected from the same poses. Incomplete twelve-pose walks have separate complete sixteen-pose sources. The importer rejects missing cells.

After the normal run export, `python3 scripts/BuildHoodieRun.py` restores Masyn's reviewed hoodie stride from the original full-body art. Run `python3 scripts/BakeStrides.py` to build 48 walking and running poses per direction, or 60 for the hoodie run. The baker registers the head separately, samples one silhouette per cell and removes transparent side margins. Then use `python3 scripts/AlignRunPhases.py` to match the costume origins to that stride.

Run `python3 scripts/MeasureGaitContacts.py` after the finished atlases are in place. It measures the planted sole and compares poses against the same direction's standing drawing. Those measurements keep the sprite grounded during play and give the renderer a short, believable last step.

`BuildActivities.py` publishes complete-body skating, tricks, wakeboarding, seated vehicle driving, cycling, surfing and fishing. Each available source has eight poses per direction. Bicycles and the family's axolotls are separate props beneath the person. Fishing bodies contain no rod: the canvas draws one pole, line and bobber. Uniform row scaling preserves anatomy and fits every pose inside its canvas; a seated figure is not stretched to standing height.

All fifteen appearances now have complete drawings for all nine activity variants. No component-animation sources or outputs remain. `DirectionRows.json` preserves the visually checked Minish mounted-fishing rear-view correction. `ActivityPrompts.json` records the selected generation/edit inputs, including the completed missing north-facing fishing poses.

`Gait.json` owns nominal cycle timing: 1040 ms walking, 880 ms running. `Gait.js` accumulates phase from actual travel at the selected movement speed; Shift no longer accelerates an already separate run cycle again. Switching speed or loading the matching walking fallback preserves the same leading foot. Zero-time input redraws retain the moving stride. Animal, ability, fishing and vehicle clocks are separate.

`BikeFit.json` defines a single 1.3-unit rental size. Exported bicycles compensate for the owner's height, with roomier canvases and saddle-aligned bodies. `Appearances.json` shares those heights with `Movement.js`. The renderer uses each person's usual height for cycling, and nameplates follow the actual elevated head.

The greeting, flight transitions and Q actions retain their separate full-body sources in `actions/` and `animation/`, published by `PreparePeople.py`. It skips the newer movement/activity atlases.

## Rebuild and inspect

```sh
python3 scripts/BuildPeople.py --all
python3 scripts/BuildActivities.py --all
python3 scripts/CleanSprites.py --write --people
python3 scripts/VerifySprites.py
python3 scripts/VerifyDirections.py
python3 scripts/VerifyWorldAssets.py
python3 scripts/PreviewPeople.py
```

For bike fitting alone, use `BuildActivities.py --all --actions=bike`. `PoseGuide.py` and `ActivityGuide.py` draw anatomical reference diagrams for new artwork; those diagrams are not runtime sprites. Prompts record use of the built-in image tool. No image API key or production dependency is needed.

`CleanSprites.py` removes detached 1–3-pixel islands more than two pixels away from the body, preserving nearby antenna and whisker tips. Coastal sprites retain their authored origins. Run `python3 scripts/RepairAnimalSprites.py --fragments` for the visually reviewed neighboring-frame scraps in aquatic and dragonfly artwork. Fixed-origin drawings keep their authored raised feet and body motion; cleanup does not realign airborne poses. After changing creatures as well, run the cleanup without `--people`. `SpriteAudit.json` records the work. Content hashes refresh changed images in both the game and CSS previews.

`python3 scripts/RepairAnimalSprites.py --reviewed` repairs the individually checked eel, shark, butterfly, dragonfly and other creature cells. It also restores the intact swallow wing drawings at the two malformed in-between samples. The edit coordinates apply to the shipped atlas layout.

Run `python3 scripts/MeasureHabitatFrames.py` after updating the inspection atlases. It measures per-frame contact points and detects reversed drawings in the movement cycle. `HabitatSurfaces.js` maps the paths along each painting's branches, ledges and substrate. It also traces foreground objects that can hide a creature passing behind them. Update both sets of coordinates when replacing a habitat background.

`VerifySprites.py` checks actual PNG dimensions, usable frames, alpha, palettes, margins, origins and distinct movement poses. `VerifyDirections.py` checks every canonical left/right reflection, including activities. These checks cannot judge anatomy or artistic quality; inspect the published sheets and workshop too. `PreviewPeople.py` produces the review sheets and animated family preview in `docs/`.

Only small published atlases are served. Original working art stays outside `public/`. The scene image cache retains at most 192 MiB of recently used decoded images, apart from a single oversized requested image; it releases resolved loading promises as well. The renderer keeps no second permanent reference to native atlases and can reload evicted costumes. Only converted legacy previews have an additional cache, bounded to 24 entries. Costume changes share appearance lookups across walking, riding and fishing.

## Habitat movement

`ResidentFrames.js` builds a native-resolution strip when a habitat opens. Each 24-cell loop follows the visible body bounds. Swimmers and turtles have 13 additional turning cells. Per-cell contact measurements attach the feet to the paths in `HabitatSurfaces.js`. The last three strips are cached. The original atlas remains visible during loading and is used as the fallback.
