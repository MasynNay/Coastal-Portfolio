"""Choreograph the hoodie run from the original complete-body drawings.

Each row lists two support/flight arcs in order. The high-rate display samples
reuse the intact drawing at that phase, with a subpixel contact baseline.
Neither legs nor faces are warped between dissimilar poses.
"""

import hashlib
import json
import math

from PIL import Image, ImageOps

from BuildPeople import ROOT, WIDTH, HEIGHT, FOOT, source_poses, view_source


# Heel strike, weight transfer, passing, push-off, and flight. The profile
# drawings distinguish the near and far arm between the two halves.
STRIDES = {
    "south": (4, 1, 3, 5, 11, 0, 7, 6, 8, 12, 9, 2),
    "southwest": (1, 2, 4, 5, 6, 7, 3, 14, 15, 10, 12, 13),
    "west": (1, 0, 4, 3, 10, 5, 15, 13, 14, 11, 9, 7),
    "northwest": (8, 9, 10, 11, 13, 15, 7, 12, 5, 6, 1, 4),
    "north": (1, 3, 6, 8, 11, 15, 0, 2, 5, 9, 10, 14),
}
SAMPLES_PER_KEY = 4


def run_baseline(frame, phase):
    """Place the lower sole on the path or lift it through a short flight."""
    half = (phase * 2) % 1
    flight = max(0, (half - 0.76) / 0.24)
    clearance = 5 * math.sin(math.pi * flight)
    return round(frame.getbbox()[3] + clearance, 2)


def main():
    path = ROOT / "src/world/SpriteSheets.json"
    sheets = json.loads(path.read_text())
    sheet = sheets["masyn-run"]
    cycle = len(STRIDES["south"]) * SAMPLES_PER_KEY
    rows = []
    for view, keys in enumerate(STRIDES.values()):
        poses, anchors = source_poses(view_source("masyn", view), "run", "masyn")
        # At the contacts, use authored art with the original head axis. The
        # renderer pivots on the sole rather than recentering the running body.
        row = []
        for col in range(cycle):
            key = keys[col // SAMPLES_PER_KEY]
            frame = poses[key]
            baseline = run_baseline(frame, col / cycle)
            row.append((frame, anchors[key], baseline))
        row.append((poses[-1], anchors[-1], FOOT))
        rows.append(row)
    for facing in (3, 2, 1):
        rows.append([
            (ImageOps.mirror(frame), WIDTH - 1 - anchor, baseline)
            for frame, anchor, baseline in rows[facing]
        ])

    # Trim clear columns equally on both sides so opposite views stay paired.
    bounds = [frame.getbbox() for row in rows for frame, _, _ in row]
    trim = max(0, min(min(box[0], WIDTH - box[2]) for box in bounds) - 5)
    width = WIDTH - trim * 2
    atlas = Image.new("RGBA", (width * (cycle + 1), HEIGHT * len(rows)))
    anchors, baselines = [], []
    for r, row in enumerate(rows):
        for c, (frame, anchor, baseline) in enumerate(row):
            artwork = frame.crop((trim, 0, WIDTH - trim, HEIGHT))
            atlas.paste(artwork, (c * width, r * HEIGHT))
            anchors.append(anchor - trim)
            baselines.append(baseline)

    color = atlas.convert("RGB").quantize(colors=128, dither=Image.Dither.NONE)
    final = color.convert("RGBA")
    final.putalpha(atlas.getchannel("A"))
    asset = ROOT / ("public" + sheet["src"])
    final.save(asset, optimize=True)
    sheet.update(
        cw=width,
        previewWidth=width,
        columns=cycle + 1,
        cycleFrames=cycle,
        idleFrame=cycle,
        keyFrameStep=SAMPLES_PER_KEY,
        anchors=anchors,
        baselines=baselines,
        footfallProfile=True,
        revision=hashlib.sha256(asset.read_bytes()).hexdigest()[:12],
    )
    path.write_text(json.dumps(sheets, indent=2) + "\n")
    print(f"Packed {len(rows)} hoodie run views with two planted arcs each.")


if __name__ == "__main__":
    main()
