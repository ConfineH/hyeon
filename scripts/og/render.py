"""Fit the approved Open Graph artwork to 1200×630 and derive the Spanish card.

The English card is the approved bitmap, scaled uniformly and cropped by a few
pixels so it fills 1200×630 without stretching. The Spanish card is that same
bitmap with only the two translated lines changed:

- Product, Solutions & Technology → Producto, soluciones y tecnología
- PERSONAL PORTFOLIO → PORTFOLIO PERSONAL

The portfolio label is the same two words swapped in place, so those letters
stay the original pixels. The subtitle is set in Inter Medium, the face that
matches the approved line, on the same origin and in the same color.

    python3 scripts/og/render.py
"""

from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[2]
SOURCE = Path(__file__).resolve().parent / "approved-en.png"
FONT = Path(__file__).resolve().parent / "fonts" / "Inter-Medium.ttf"
PUBLIC = ROOT / "public"

WIDTH = 1200
HEIGHT = 630
SUBTITLE_SIZE = 56
SUBTITLE_ORIGIN = (120, 487)
SUBTITLE_COLOR = (244, 239, 227)
BACKGROUND = (15, 10, 6)
ENGLISH_SUBTITLE = "Product, Solutions & Technology"
SPANISH_SUBTITLE = "Producto, soluciones y tecnología"


def to_card(image):
    image = image.convert("RGB")
    scale = HEIGHT / image.height
    resized_width = round(image.width * scale)
    resized = image.resize((resized_width, HEIGHT), Image.Resampling.LANCZOS)
    if resized_width == WIDTH:
        return resized
    if resized_width > WIDTH:
        left = (resized_width - WIDTH) // 2
        return resized.crop((left, 0, left + WIDTH, HEIGHT))
    canvas = Image.new("RGB", (WIDTH, HEIGHT), BACKGROUND)
    canvas.paste(resized, ((WIDTH - resized_width) // 2, 0))
    return canvas


def ink_bounds(gray, threshold=28):
    mask = gray > threshold
    rows = np.where(mask.any(axis=1))[0]
    cols = np.where(mask.any(axis=0))[0]
    if len(rows) == 0 or len(cols) == 0:
        raise RuntimeError("No ink found while editing the Spanish card")
    return int(cols[0]), int(rows[0]), int(cols[-1]) + 1, int(rows[-1]) + 1


def fill(image, box, color=BACKGROUND):
    draw = ImageDraw.Draw(image)
    draw.rectangle(box, fill=color)


def replace_subtitle(image):
    gray = np.array(image.convert("L"))
    # The approved subtitle sits in this band, clear of the name and the H.
    region = gray[482:570, 100:1100]
    left, top, right, bottom = ink_bounds(region)
    box = (100 + left - 6, 482 + top - 8, 100 + right + 8, 482 + bottom + 8)
    fill(image, box)
    draw = ImageDraw.Draw(image)
    font = ImageFont.truetype(FONT, SUBTITLE_SIZE)
    draw.text(SUBTITLE_ORIGIN, SPANISH_SUBTITLE, font=font, fill=SUBTITLE_COLOR)
    # The translated line has to stay clear of the outlined H.
    rendered = Image.new("L", image.size, 0)
    ImageDraw.Draw(rendered).text(SUBTITLE_ORIGIN, SPANISH_SUBTITLE, font=font, fill=255)
    ink = np.array(rendered) > 0
    columns = np.where(ink.any(axis=0))[0]
    if columns[-1] > 1180:
        raise RuntimeError(f"Spanish subtitle reaches x={columns[-1]} and would meet the H")


def swap_label(image):
    gray = np.array(image.convert("L"))
    region = gray[720:800, 1080:1700]
    left, top, right, bottom = ink_bounds(region, threshold=32)
    absolute = (1080 + left, 720 + top, 1080 + right, 720 + bottom)
    strip = gray[absolute[1] : absolute[3], absolute[0] : absolute[2]]
    columns = strip > 32
    occupied = columns.any(axis=0)
    gaps = []
    start = None
    for index, on in enumerate(occupied):
        if not on and start is None:
            start = index
        elif on and start is not None:
            gaps.append((start, index))
            start = None
    if start is not None:
        gaps.append((start, len(occupied)))
    inner = [gap for gap in gaps if gap[0] > 30 and gap[1] < len(occupied) - 30]
    if not inner:
        raise RuntimeError("Could not find the space between PERSONAL and PORTFOLIO")
    gap = max(inner, key=lambda item: item[1] - item[0])
    word_box = (absolute[0], absolute[1] - 2, absolute[2], absolute[3] + 2)
    personal = image.crop((word_box[0], word_box[1], word_box[0] + gap[0], word_box[3]))
    portfolio = image.crop((word_box[0] + gap[1], word_box[1], word_box[2], word_box[3]))
    fill(image, (word_box[0] - 2, word_box[1], word_box[2] + 2, word_box[3]))
    gap_width = gap[1] - gap[0]
    image.paste(portfolio, (word_box[0], word_box[1]))
    image.paste(personal, (word_box[0] + portfolio.width + gap_width, word_box[1]))


def main():
    approved = Image.open(SOURCE).convert("RGB")
    spanish = approved.copy()
    replace_subtitle(spanish)
    swap_label(spanish)
    to_card(approved).save(PUBLIC / "og-en.png", "PNG")
    to_card(spanish).save(PUBLIC / "og-es.png", "PNG")
    for name in ("og-en.png", "og-es.png"):
        card = Image.open(PUBLIC / name)
        if card.size != (WIDTH, HEIGHT):
            raise RuntimeError(f"{name} is {card.size}")
        print(f"{name} {card.size[0]}×{card.size[1]}")


if __name__ == "__main__":
    main()
