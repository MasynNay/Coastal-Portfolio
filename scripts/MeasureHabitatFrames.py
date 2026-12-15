"""Measure contact and detect reversed poses in the collection inspection atlases."""

import json
from pathlib import Path

import numpy as np
from PIL import Image


ROOT = Path(__file__).resolve().parents[1]
WORLD = ROOT / "src/world"


def sample(frame):
    # Premultiply so fully transparent atlas padding cannot affect alignment.
    rgba = np.asarray(frame.resize((40, 36), Image.Resampling.BOX), dtype=np.float32)
    rgba[:, :, :3] *= rgba[:, :, 3:] / 255
    return rgba


def error(reference, candidate):
    return min(
        np.abs(reference - np.roll(candidate, (y, x), axis=(0, 1))).mean()
        for y in (-1, 0, 1) for x in (-2, 0, 2)
    )


def measure(sheet):
    width, height = sheet["width"], sheet["height"]
    with Image.open(ROOT / ("public" + sheet["src"])) as atlas:
        frames = [atlas.crop((i * width, 0, (i + 1) * width, height)).convert("RGBA")
                  for i in range(sheet["columns"])]
    reference = sample(frames[0])
    contact, reversed_frames = [], []
    for index, frame in enumerate(frames):
        alpha = np.asarray(frame.getchannel("A")) >= 115
        # A lone stray pixel must not make the animal float above its perch.
        rows = np.where(alpha.sum(axis=1) >= 3)[0]
        contact.append(round((rows[-1] + 1) / height * 100))
        if index:
            pixels = sample(frame)
            forward, reverse = error(reference, pixels), error(reference, pixels[:, ::-1])
            if forward - reverse > 3.0 and reverse / forward < 0.74:
                reversed_frames.append(index)
    return dict(revision=sheet["revision"], contact=contact, reversed=reversed_frames)


def main():
    sheets = json.loads((WORLD / "CollectionArt.json").read_text())
    result = {key: measure(sheet) for key, sheet in sheets.items()}
    output = ",\n".join(f"  {json.dumps(key)}: {json.dumps(record)}" for key, record in result.items())
    (WORLD / "HabitatFrames.json").write_text("{\n" + output + "\n}\n")
    print(f"Measured {sum(sheet['columns'] for sheet in sheets.values())} frames; "
          f"{sum(bool(record['reversed']) for record in result.values())} sheets have flipped poses.")


if __name__ == "__main__":
    main()
