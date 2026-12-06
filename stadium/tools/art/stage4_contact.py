"""A small contact sheet of the stage-4 PixelLab art: docs/stage4-sheets.png.
Each character sheet is shown as its south-east row (all frames) at actual pixel size, plus two facing men where the
sheet is a two-man pose (hug, kiss); the gib strips are shown at 2x. Usage: python3 tools/art/stage4_contact.py"""
import os
from PIL import Image, ImageDraw

ROOT = os.path.join(os.path.dirname(__file__), "..", "..")
ART, WORLD = os.path.join(ROOT, "assets", "art"), os.path.join(ROOT, "assets", "world")
C = 88
SHEETS = [f"{t}-{a}" for a in ("dance", "hug", "kiss", "plead", "burger") for t in ("england", "portugal")] + ["suit-plead", "fan-boo", "lad-boo", "woman-boo"]
GIBS = ["fx-gib-arm", "fx-gib-leg", "fx-gib-head", "fx-gib-torso", "fx-gib-guts", "fx-ball-fizz"]
BG = (74, 120, 66, 255)


def crop_fig(cell):
    """Trim a cell to its figure, keeping 4 px."""
    b = cell.getbbox()
    return cell.crop((max(0, b[0] - 4), max(0, b[1] - 4), min(C, b[2] + 4), min(C, b[3] + 4))) if b else cell


def main():
    rows = []
    for n in SHEETS:
        p = os.path.join(ART, f"{n}.png")
        if not os.path.exists(p): continue
        im = Image.open(p).convert("RGBA"); f = im.width // C
        # Rows: S, SE, E, NE, N, NW, W, SW. Show S and E rows, every frame, cropped to the figure band.
        strip = Image.new("RGBA", (f * 56, 2 * 64), BG)
        for r, row in enumerate((0, 2)):
            for i in range(f):
                cell = im.crop((i * C, row * C, i * C + C, row * C + C))
                strip.alpha_composite(cell.crop((16, 14, 72, 78)), (i * 56, r * 64))
        if n.split("-")[1] in ("hug", "kiss"):  # the pair: one facing east, one facing west, last frame
            pair = Image.new("RGBA", (88, 64), BG)
            e = im.crop(((f - 1) * C, 2 * C, f * C, 3 * C)).crop((16, 14, 72, 78))
            w = im.crop(((f - 1) * C, 6 * C, f * C, 7 * C)).crop((16, 14, 72, 78))
            pair.alpha_composite(e, (6, 0)); pair.alpha_composite(w, (26, 0))
            s2 = Image.new("RGBA", (strip.width + 96, strip.height), BG); s2.alpha_composite(strip); s2.alpha_composite(pair, (strip.width + 8, 32)); strip = s2
        rows.append((n, strip))
    for n in GIBS:
        p = os.path.join(WORLD, f"{n}.png")
        if not os.path.exists(p): continue
        im = Image.open(p).convert("RGBA")
        s = Image.new("RGBA", (im.width * 2, im.height * 2), BG); s.alpha_composite(im.resize((im.width * 2, im.height * 2), Image.NEAREST))
        rows.append((n + " (2x)", s))
    W = max(r[1].width for r in rows) + 110; H = sum(r[1].height + 4 for r in rows)
    out = Image.new("RGBA", (W, H), (30, 30, 30, 255)); d = ImageDraw.Draw(out); y = 0
    for n, s in rows:
        d.text((4, y + s.height // 2 - 6), n, fill=(235, 235, 235, 255)); out.alpha_composite(s, (110, y)); y += s.height + 4
    out.convert("RGB").quantize(128, method=Image.Quantize.MEDIANCUT).save(os.path.join(ROOT, "docs", "stage4-sheets.png"), optimize=True); print(W, H)


if __name__ == "__main__":
    main()
