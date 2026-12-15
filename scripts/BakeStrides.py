"""Bake the 8 directional family gaits from the complete-body key drawings.

Run after the base people and hoodie imports. Only key poses are read, so
rerunning this pass never interpolates previously generated in-betweens.
"""
from concurrent.futures import ThreadPoolExecutor
import hashlib
import json
import math

import cv2
import numpy as np
from PIL import Image

from BuildInbetweens import ROOT, WORLD, feature, read, remap


def body_motion(a, b, y):
    # Follow the fast shoes separately from the larger upper-body shapes.
    def track(window):
        return cv2.calcOpticalFlowFarneback(a, b, None, 0.5, 3, window, 4, 5, 1.15, 0)
    flow = track(17)
    legs = track(11)
    flow += (legs - flow) * np.clip((y - 83) / 25, 0, 0.78)[:, :, None]
    flow = cv2.GaussianBlur(flow, (7, 7), 1.3)
    # Keep hair, eyes, hats and beards on a single rigid head axis.
    mask = (a[42:67] > 50)
    head = np.median(flow[42:67][mask], axis=0) if mask.any() else np.zeros(2)
    head = np.clip(head, -4, 4)
    flow = head + (flow - head) * np.clip((y - 62) / 17, 0, 1)[:, :, None]
    limit = np.maximum(1, np.linalg.norm(flow, axis=2) / 17)
    return flow / limit[:, :, None]


def pose_at(source, field, t, x, y):
    pose = remap(source, x - field[..., 0] * t, y - field[..., 1] * t)
    alpha = pose[..., 3]
    # Never borrow a fringe from a neighbouring cell.
    _, labels, stats, _ = cv2.connectedComponentsWithStats(alpha, connectivity=8)
    small = stats[:, cv2.CC_STAT_AREA] < 9
    small[0] = False
    pose[small[labels]] = 0
    area = np.count_nonzero(alpha) / np.count_nonzero(source[..., 3])
    if not 0.88 < area < 1.13 or alpha[[0,-1]].any() or alpha[:,[0,-1]].any():
        return source
    return pose


def transition(a, b, steps, x, y):
    # A whole frame comes from one side of the transition. Search for the
    # cleanest handover, rather than superimposing translucent limbs.
    light_a, light_b = feature(a), feature(b)
    forward = body_motion(light_a, light_b, y)
    backward = body_motion(light_b, light_a, y)
    lead = [a] + [pose_at(a, forward, i / steps, x, y) for i in range(1, steps)]
    trail = [pose_at(b, backward, 1 - i / steps, x, y) for i in range(1, steps)] + [b]
    def cost(seq):
        fields = [feature(im).astype(np.float32) for im in seq]
        gaps = [np.mean(np.abs(f - g)) for f, g in zip(fields, fields[1:])]
        return sum(g * g for g in gaps) + max(gaps) ** 2
    candidates = [lead[:i] + trail[i-1:] for i in range(1, steps+1)]
    return min(candidates, key=cost)[:-1]


def pack(image, path):
    # Preserve each original palette entry exactly, including black outlines.
    data = image.copy()
    data[data[..., 3] == 0] = 0
    colors, indices = np.unique(data.view(np.uint32), return_inverse=True)
    if len(colors) > 256:
        Image.fromarray(data).save(path, compress_level=7)
        return
    assert colors[0] == 0
    out = Image.fromarray(indices.reshape(data.shape[:2]).astype('uint8'), 'P')
    out.putpalette(colors.view(np.uint8).reshape(-1,4)[:, :3].flatten().tolist())
    out.save(path, transparency=0, compress_level=9)


def bake(sheet):
    hoodie = sheet["id"] == "masyn-run"
    keys, step = (12, 5) if hoodie else (16, 3)
    count = keys * step
    stride = sheet["cycleFrames"] // keys
    width, height, cols = sheet["cw"], sheet["ch"], sheet["columns"]
    assert sheet["cycleFrames"] == keys * stride and sheet["canonicalDirections"]
    path = ROOT / ("public" + sheet["src"])
    with Image.open(path) as im:
        source = np.asarray(im.convert("RGBA"))
    src = source.reshape(8, height, cols, width, 4).transpose(0, 2, 1, 3, 4)
    frames = np.zeros((8, count+1, height, width, 4), dtype=np.uint8)
    x, y = np.meshgrid(np.arange(width, dtype='f'), np.arange(height, dtype='f'))
    anchors = np.zeros((8, count+1))
    for r in range(5):
        for i in range(keys):
            j = (i + 1) % keys
            frames[r, i*step:(i+1)*step] = transition(src[r,i*stride], src[r,j*stride], step, x, y)
            origins = sheet["anchors"][r*cols:(r+1)*cols]
            anchors[r, i*step:(i+1)*step] = np.linspace(origins[i*stride], origins[j*stride], step, endpoint=False)
        frames[r, count] = src[r, -1]
        anchors[r, count] = origins[-1]
    for r in range(1, 4):
        frames[8-r] = frames[r, :, :, ::-1]
        anchors[8-r] = width - 1 - anchors[r]

    # Trim empty columns symmetrically. Leave the vertical registration intact.
    visible = np.where(frames[...,3].any(axis=(0,1,2)))[0]
    trim = int(max(0, min(visible[0], width - 1 - visible[-1]) - 5))
    width -= 2 * trim
    result = frames[:,:,:,trim:trim+width].transpose(0,2,1,3,4)
    pack(result.reshape(8*height, (count+1)*width, 4), path)
    if hoodie:
        baselines = []
        for row in frames:
            for i, pose in enumerate(row):
                foot = int(np.nonzero(pose[...,3])[0].max()) + 1
                arc = np.clip(((i * 2 / count) % 1 - 0.76) / 0.24, 0, 1)
                baselines.append(round(foot + 5 * math.sin(math.pi * arc), 2))
        sheet["baselines"] = baselines
    sheet.update(cw=width, previewWidth=width, columns=count+1, idleFrame=count,
                 cycleFrames=count, keyFrameStep=step, anchors=(anchors-trim).round(3).flatten().tolist(),
                 frameMs=read("Gait")[sheet["action"]+"CycleMs"] / count,
                 revision=hashlib.sha256(path.read_bytes()).hexdigest()[:12])
    distinct = [len({pose.tobytes() for pose in row[:-1]}) for row in frames]
    print(sheet["id"], min(distinct), max(distinct), path.stat().st_size, flush=True)


if __name__ == "__main__":
    sheets = read("SpriteSheets")
    targets = [sheets[a["asset"] + suffix] for a in read("Appearances") for suffix in ("", "-run")]
    with ThreadPoolExecutor(max_workers=4) as workers:
        list(workers.map(bake, targets))
    sheets["costume-home"] = dict(sheets["costume-airbender"], id="costume-home")
    (WORLD / "SpriteSheets.json").write_text(json.dumps(sheets, indent=2) + "\n")
