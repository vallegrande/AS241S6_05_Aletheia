"""
Extract the 10 mascot poses from static/ilustraciones.jpg (5x2 grid on green screen)
into transparent PNGs in static/bots/.
Strategy:
  - greenness = G - max(R, B): green screen pixels are strongly green
  - soft alpha band around the threshold for feathered edges
  - despill: clamp G to max(R, B) on kept pixels (mascot has no legit green)
  - slice grid, autocrop to content, pad, downscale to <= 560px
"""
from pathlib import Path
from PIL import Image
import numpy as np
from scipy import ndimage

ROOT = Path(r"C:\Users\carlo\Desktop\Aletheia")
SRC = ROOT / "static" / "ilustraciones.jpg"
OUT = ROOT / "static" / "bots"
OUT.mkdir(parents=True, exist_ok=True)

img = Image.open(SRC).convert("RGB")
W, H = img.size
print(f"source: {W}x{H}")

arr = np.asarray(img).astype(np.int16)
R = arr[:, :, 0]
G = arr[:, :, 1]
B = arr[:, :, 2]

# greenness metric: how much G dominates over both R and B
greenness = G - np.maximum(R, B)

# soft alpha: 0 where very green, 1 where clearly not green; band feathers edges
LO, HI = 18, 60  # greenness thresholds
alpha = np.clip((HI - greenness) / (HI - LO), 0.0, 1.0)

# also kill near-pure-green even if dim (dark green shadow fringe)
sat_green = (G > 70) & (greenness > 10)
alpha[sat_green] = 0.0

# despill on kept pixels: no legit green in the mascot palette
maxRB = np.maximum(R, B)
G2 = np.minimum(G, maxRB)

out = np.dstack([R, G2, B]).astype(np.float32)
# un-premultiply light spill: pull residual green tint toward neutral
out[:, :, 1] = np.where(alpha > 0, out[:, :, 1], G)

rgba = np.dstack([out, alpha * 255.0]).astype(np.uint8)

# slice 5x2
COLS, ROWS = 5, 2
names = [
    ["wave", "thumb", "think", "point-up", "point-side"],
    ["tablet", "fly", "open", "cheer", "heart"],
]
cw, ch = W / COLS, H / ROWS

for r in range(ROWS):
    for c in range(COLS):
        x0, x1 = int(c * cw), int((c + 1) * cw)
        y0, y1 = int(r * ch), int((r + 1) * ch)
        cell = rgba[y0:y1, x0:x1]
        a = cell[:, :, 3]
        ys, xs = np.where(a > 8)
        if len(xs) == 0:
            print(f"empty cell {r},{c}")
            continue
        pad = 6
        bx0 = max(0, xs.min() - pad)
        bx1 = min(cell.shape[1], xs.max() + pad)
        by0 = max(0, ys.min() - pad)
        by1 = min(cell.shape[0], ys.max() + pad)
        crop = cell[by0:by1, bx0:bx1]

        # drop floating debris: keep only components overlapping the largest one
        a2 = crop[:, :, 3] > 8
        lbl, n = ndimage.label(a2)
        if n > 1:
            sizes = ndimage.sum(a2, lbl, range(1, n + 1))
            keep = set()
            biggest = int(np.argmax(sizes)) + 1
            # largest component + any component with >= 8% of its size (e.g. flame jets)
            for i, s in enumerate(sizes, start=1):
                if s >= sizes[biggest - 1] * 0.08:
                    keep.add(i)
            mask = np.isin(lbl, list(keep))
            crop = crop.copy()
            crop[:, :, 3] = np.where(mask, crop[:, :, 3], 0)

        im = Image.fromarray(crop, "RGBA")
        # downscale so max dimension <= 560
        m = max(im.size)
        if m > 560:
            s = 560 / m
            im = im.resize((max(1, round(im.width * s)), max(1, round(im.height * s))), Image.LANCZOS)
        name = names[r][c]
        im.save(OUT / f"bot-{name}.png")
        print(f"bot-{name}.png  {im.width}x{im.height}")

print("done ->", OUT)
