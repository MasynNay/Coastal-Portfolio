"""Repair audited animal frames without changing their animation or source art.

Run from the repository root with python3 scripts/RepairAnimalSprites.py.
FineSprites.json lists map sprites whose thin features need extra resolution.
"""

import hashlib
import json
import sys
from PIL import Image
import ImportSprites as sprites
from ImportCollectibles import FINE_SPRITES, pack
from SpriteCutout import components

ROOT = sprites.ROOT
WORLD = ROOT / "src/world"
COLLECTION = ROOT / "docs/source-assets/collections"


def read_manifest(name):
    return json.loads((WORLD / f"{name}.json").read_text())


def save_manifest(name, data):
    (WORLD / f"{name}.json").write_text(json.dumps(data, indent=2) + "\n")


def repair_frames(sheet, edits, baseline=None):
    """Clear only inspected debris regions in specified atlas cells."""
    path = ROOT / ("public" + sheet["src"])
    image = Image.open(path).convert("RGBA")
    width = sheet.get("cw", sheet.get("width"))
    height = sheet.get("ch", sheet.get("height"))
    changed = False
    for column, row, region in edits:
        x, y = column * width, row * height
        bounds = (x, y, x + width, y + height)
        cell = image.crop(bounds)
        if cell.crop(region).getbbox() is None:
            continue
        if baseline:
            _, body = max(components(cell), key=lambda part: len(part[0]))
            # A repaired pose already reaches the debris region with its feet.
            if body[3] >= region[1]:
                continue
        cell.paste((0, 0, 0, 0), region)
        if baseline:
            cutout = cell.crop(cell.getbbox())
            aligned = Image.new("RGBA", cell.size)
            aligned.alpha_composite(
                cutout, ((width - cutout.width) // 2, baseline - cutout.height)
            )
            cell = aligned
        image.paste(cell, bounds)
        changed = True
    if changed:
        options = (
            {"lossless": True, "method": 6}
            if path.suffix == ".webp"
            else {"optimize": True}
        )
        image.save(path, **options)
    sheet["revision"] = hashlib.sha256(path.read_bytes()).hexdigest()[:12]


def repair_reviewed_motion():
    """Remove photographed-sheet spill at the listed frame coordinates only."""
    repairs = {
        "CollectionArt": {
            "fish-aurora": [(4, 53, 147, 19, 19), (5, 55, 145, 14, 15), (6, 58, 169, 19, 9)],
            "fish-bamboo-shark": [(4, 17, 74, 10, 17)],
            "fish-epaulette-shark": [(2, 17, 76, 8, 23)],
            "fish-leopard-shark": [(2, 17, 77, 42, 56), (3, 16, 82, 34, 46), (4, 33, 87, 6, 15), (5, 33, 84, 7, 17), (6, 33, 81, 8, 20)],
            "fish-swordtail": [(6, 24, 156, 18, 22)],
            "dragonfly-green": [(2, 30, 33, 19, 43), (3, 30, 31, 23, 41)],
            "dragonfly-hawker": [(6, 35, 80, 7, 22)],
            "butterfly-driftwood": [(4, 163, 176, 20, 8), (4, 41, 177, 18, 7)],
            "fish-yellow-boxfish": [(6, 154, 179, 42, 5)],
            "fish-blue-ribbon-eel": [(0, 170, 111, 37, 29), (1, 169, 111, 37, 29), (4, 45, 158, 24, 23), (5, 45, 158, 24, 23)],
            "fish-baby-zebra-shark": [(2, 23, 103, 34, 12), (3, 29, 106, 16, 10)],
            "fish-baby-hooded-carpetshark": [(2, 17, 104, 9, 15)],
            "fish-baby-coral-catshark": [(2, 17, 102, 8, 16)],
            "fish-blue-ringed-octopus": [(4, 74, 49, 30, 9)],
        },
        "SpriteSheets": {
            "fish-leopard-shark": [(2, 8, 18, 10, 13), (3, 8, 20, 8, 10)],
            "fish-swordtail": [(6, 34, 79, 6, 7), (7, 34, 83, 5, 5)],
            "dragonfly-green": [(2, 16, 31, 4, 7), (3, 17, 34, 3, 5)],
            "butterfly-driftwood": [(4, 47, 58, 5, 2), (5, 49, 58, 5, 2)],
            "fish-blue-ribbon-eel": [(0, 50, 22, 11, 8), (1, 51, 22, 11, 8), (4, 11, 36, 7, 6), (5, 12, 38, 7, 5)],
            "fish-baby-zebra-shark": [(2, 8, 23, 8, 2), (3, 9, 24, 6, 3)],
            "ladybug-peach": [(2, 19, 28, 6, 4), (3, 20, 28, 6, 4)],
        },
    }
    from CleanSprites import islands, noise_pixels

    fixed = []
    for book_name, assets in repairs.items():
        book = read_manifest(book_name)
        for name, marks in assets.items():
            s = book[name]
            path = ROOT / ("public" + s["src"])
            image = Image.open(path).convert("RGBA")
            width = s.get("cw", s.get("width"))
            height = s.get("ch", s.get("height"))
            changed = 0
            for column in {column for column, *_ in marks}:
                rect = (column * width, 0, (column + 1) * width, height)
                cell = image.crop(rect)
                for fragment in islands(cell)[1:]:
                    # Retain the connected body and any legitimate antennae.
                    # The target mark must contain the majority of a fragment.
                    if any(
                        sum(x-1 <= px < x+w+1 and y-1 <= py < y+h+1 for px, py in fragment)
                        > len(fragment) * 0.6
                        for c, x, y, w, h in marks if c == column
                    ):
                        for point in fragment:
                            cell.putpixel(point, (0, 0, 0, 0))
                        changed += len(fragment)
                image.paste(cell, rect)
            if changed:
                options = {"lossless": True, "method": 6} if path.suffix == ".webp" else {"optimize": True}
                image.save(path, **options)
                fixed.append((name, changed))
            s["revision"] = hashlib.sha256(path.read_bytes()).hexdigest()[:12]
        save_manifest(book_name, book)

    # Tiny detached pixels in four bicycle sheets came from the diagonal
    # sampling pass. Recheck the complete cells and update their cache keys.
    sheets = read_manifest("SpriteSheets")
    for look in ("costume-portfolio", "costume-ezra-spider"):
        for bike in ("acro", "mach"):
            name = f"{look}-bike-{bike}"
            s = sheets[name]
            path = ROOT / ("public" + s["src"])
            img = Image.open(path).convert("RGBA")
            width, height = s["cw"], s["ch"]
            removed = 0
            for row in range(s["rows"]):
                for col in range(s["columns"]):
                    rect = (col * width, row * height, (col + 1) * width, (row + 1) * height)
                    cell = img.crop(rect)
                    noise = noise_pixels(cell)
                    if noise:
                        for point in noise:
                            cell.putpixel(point, (0, 0, 0, 0))
                        img.paste(cell, rect)
                        removed += len(noise)
            if removed:
                img.save(path, optimize=True)
                fixed.append((name, removed))
            s["revision"] = hashlib.sha256(path.read_bytes()).hexdigest()[:12]
    save_manifest("SpriteSheets", sheets)

    # Two synthetic in-betweens on the swallow cut into the wing root.
    # Hold the preceding intact drawing through each affected sample.
    coast = read_manifest("CoastArt")
    swallow = coast["swallow-flight"]
    path = ROOT / ("public" + swallow["src"])
    atlas = Image.open(path).convert("RGBA")
    width, height = swallow["cw"], swallow["ch"]
    for column in (11, 13):
        intact = atlas.crop(((column - 1) * width, 0, column * width, height))
        atlas.paste(intact, (column * width, 0))
    atlas.save(path, optimize=True)
    swallow["revision"] = hashlib.sha256(path.read_bytes()).hexdigest()[:12]
    save_manifest("CoastArt", coast)
    return fixed


def clean_detached_fragments():
    """Remove visually reviewed neighboring-frame scraps in map and tank art.

    Each rule describes where an unwanted fragment sits relative to the intact
    creature. This keeps real antennae, separated legs, and Ponyo's bubbles.
    No body pixels, frame dimensions, or animation origins are changed.
    """
    from CleanSprites import islands

    subjects = {
        "fish-aurora",
        "fish-pipefish",
        "fish-spiny-lobster",
        "dragonfly-emerald",
        "dragonfly-sunset",
        "dragonfly-velvetwing",
        "fish-harlequin-shrimp",
        "fish-squat-lobster",
        "fish-red-reef-prawn",
    }
    repairs = []
    for book_name in ["SpriteSheets", "CollectionArt"]:
        book = read_manifest(book_name)
        book_changed = False
        for name in sorted(subjects):
            sheet = book[name]
            path = ROOT / ("public" + sheet["src"])
            image = Image.open(path).convert("RGBA")
            width = sheet.get("cw", sheet.get("width"))
            height = sheet.get("ch", sheet.get("height"))
            removed = 0
            for row in range(image.height // height):
                for column in range(sheet.get("columns", 4)):
                    bounds = (
                        column * width,
                        row * height,
                        (column + 1) * width,
                        (row + 1) * height,
                    )
                    cell = image.crop(bounds)
                    parts = islands(cell)
                    body = set(parts[0])
                    left = min(x for x, y in body)
                    right = max(x for x, y in body) + 1
                    top = min(y for x, y in body)
                    bottom = max(y for x, y in body) + 1
                    center_x = (left + right) / 2
                    center_y = (top + bottom) / 2
                    cell_changed = False
                    for part in parts[1:]:
                        if len(part) > 300:
                            continue
                        part_left = min(x for x, y in part)
                        part_top = min(y for x, y in part)
                        part_bottom = max(y for x, y in part) + 1
                        if name in {
                            "fish-aurora", "fish-pipefish", "dragonfly-emerald"
                        }:
                            unwanted = (
                                part_left > center_x + (right - left) * 0.25
                                and part_bottom < bottom - (bottom - top) * 0.25
                            )
                        elif name == "fish-spiny-lobster":
                            unwanted = part_left > center_x + (right - left) * 0.25
                        elif name in {"dragonfly-sunset", "fish-harlequin-shrimp"}:
                            unwanted = part_top > bottom + 2
                        elif name == "dragonfly-velvetwing":
                            unwanted = part_bottom < top - 2
                        elif name == "fish-squat-lobster":
                            unwanted = part_left > right + 2
                        else:
                            unwanted = (
                                part_left > center_x + (right - left) * 0.3
                                and part_bottom < center_y
                            )
                        if not unwanted:
                            continue
                        nearby = any(
                            (x + dx, y + dy) in body
                            for x, y in part
                            for dx in range(-2, 3)
                            for dy in range(-2, 3)
                        )
                        if nearby:
                            continue
                        for point in part:
                            cell.putpixel(point, (0, 0, 0, 0))
                        removed += len(part)
                        cell_changed = True
                    if cell_changed:
                        image.paste(cell, bounds)
            if removed:
                options = (
                    {"lossless": True, "method": 6}
                    if path.suffix == ".webp"
                    else {"optimize": True}
                )
                image.save(path, **options)
                sheet["revision"] = hashlib.sha256(path.read_bytes()).hexdigest()[:12]
                repairs.append({"asset": name, "src": sheet["src"], "pixels": removed})
                book_changed = True
        if book_changed:
            save_manifest(book_name, book)
    report_path = ROOT / "docs/SpriteAudit.json"
    report = json.loads(report_path.read_text())
    report.setdefault("fragmentRepairs", []).extend(repairs)
    report_path.write_text(json.dumps(report, indent=2) + "\n")
    print(
        "Removed",
        sum(item["pixels"] for item in repairs),
        "reviewed fragment pixels from",
        len(repairs),
        "map/inspection atlases.",
    )


def main():
    legacy = read_manifest("spriteManifest")
    coast = read_manifest("CoastArt")
    detail = read_manifest("CollectionArt")

    # These three duck rows picked up the next pose's head under their feet.
    repair_frames(
        legacy["duck"],
        [(c, r, (0, 68, 96, 80)) for r in (3, 4, 5) for c in range(4)],
        baseline=78,
    )
    for name in ("duck", "goose", "fish", "koi"):
        # The right-facing art is in rows 1–3 in the migrated source sheets.
        legacy[name]["directions"] = [[row, 0] for row in range(8)]
    for sheet in legacy.values():
        # Draw directly from the authored image instead of downsampling twice.
        sheet.update(native=True, smooth=True)

    repair_frames(
        coast["mallard-flight"], [(6, 0, (43, 124, 53, 134)), (7, 0, (41, 125, 51, 134))]
    )
    repair_frames(coast["goose-canada"], [(3, 2, (37, 24, 59, 32))])
    repair_frames(
        detail["dragonfly-golden-island"],
        [(2, 0, (85, 17, 95, 25)), (3, 0, (86, 17, 97, 27))],
    )
    repair_frames(detail["fish-fire-shrimp"], [(0, 0, (161, 177, 178, 186))])

    catalog = read_manifest("Collectibles")
    indexed = {kind: {s["id"]: s for s in catalog[kind]} for kind in ("fish", "spiders")}
    updated = set()
    for job in json.loads((COLLECTION / "prompts.json").read_text()):
        kind = job["kind"]
        selected = []
        for row, species_id in enumerate(job["rows"]):
            species = indexed[kind][species_id]
            if species["art"] in FINE_SPRITES:
                selected.append((row, species))
        if not selected:
            continue
        cells, _ = sprites.extract(
            COLLECTION / (job["key"] + ".png"), 10, row_cuts=job.get("rowCuts")
        )
        for row, species in selected:
            pack(species, cells[row * 4 : row * 4 + 4], kind)
            updated.add(species["art"])
    assert updated == FINE_SPRITES, "Some reviewed map sprites have no source"
    save_manifest("spriteManifest", legacy)
    save_manifest("CoastArt", coast)
    save_manifest("CollectionArt", detail)
    # Ponyo's SVG-derived map art intentionally has soft edge coverage.
    sprites.manifest["fish-ponyo"]["softAlpha"] = True
    save_manifest("SpriteSheets", sprites.manifest)
    print("Repacked", len(updated), "fine-feature map sprites and checked the targeted repairs.")


if __name__ == "__main__":
    if "--reviewed" in sys.argv:
        fixed = repair_reviewed_motion()
        print("Reviewed detached components:", fixed)
    else:
        if "--fragments" not in sys.argv:
            main()
        clean_detached_fragments()
