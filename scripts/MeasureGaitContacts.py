"""Measure the feet and near-standing poses in the current walk/run atlases."""

import json
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
WORLD = ROOT / "src/world"


def measure(sheet):
    width, height = sheet["cw"], sheet["ch"]
    columns = sheet["columns"]
    baselines, landings = [], []
    with Image.open(ROOT / ("public" + sheet["src"])) as atlas:
        alpha = np.asarray(atlas.convert("RGBA").getchannel("A")) >= 128
    for row in range(sheet["rows"]):
        poses = alpha[row * height:(row + 1) * height].reshape(height, columns, width)
        feet = np.where(poses.sum(axis=2) >= 3, np.arange(1, height + 1)[:, None], 0).max(axis=0)
        if sheet.get("footfallProfile"):
            baseline = sheet["baselines"][row * columns:(row + 1) * columns]
        else:
            # Most drawings already stand close to footY. Preserve the brief
            # clearance suggested by a tucked run pose, bounded to one step.
            clearance = np.clip((sheet["footY"] - feet - 2) * 0.45, 0, 5)
            baseline = feet + (clearance if sheet["action"] == "run" else 0)
        baselines.extend(round(float(value), 2) for value in baseline)
        signatures = []
        for column, sole in enumerate(feet):
            center = round(sheet["anchors"][row * columns + column])
            figure = Image.fromarray(poses[:, column].astype(np.uint8) * 255)
            # Compare aligned arms and legs to the same facing's idle drawing.
            shape = figure.crop((center - 37, sole - 63, center + 37, sole))
            signatures.append(np.asarray(shape.resize((24, 24), Image.Resampling.BOX), dtype=float))
        idle = signatures[sheet["idleFrame"]]
        landings.extend(round(float(np.abs(idle - sig).mean())) for sig in signatures)
    return dict(revision=sheet["revision"], baselines=baselines, landings=landings)


def main():
    sheets = json.loads((WORLD / "SpriteSheets.json").read_text())
    data = {key: measure(sheet) for key, sheet in sheets.items()
            if sheet.get("rootAligned") and sheet.get("action") in {"walk", "run"}}
    (WORLD / "GaitContacts.json").write_text(json.dumps(data, separators=(",", ":")) + "\n")
    print(f"Measured ground contact and stop poses on {len(data)} directional sheets.")


if __name__ == "__main__":
    main()
