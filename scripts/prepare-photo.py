#!/usr/bin/env python3
"""Turn a product photo into the square web image the site uses.

    python3 scripts/prepare-photo.py SOURCE public/assets/img/products/<slug>/<name>.webp

Finds the product against its plain background, centres it on a square of that background with
the product filling about 76% of the frame (the brand asks for about 70%), and saves a 1200 x 1200
WebP or JPEG (by the destination's extension) without camera metadata. Prints the size and the
<img> width/height to use. Needs Pillow (pip install pillow).

It does not judge the photo: look at the result, and only use photos on white or ivory with no
foreign text, watermarks or busy background (see design-system/brand-book.md, "Imagery").
"""
import pathlib, sys

SIZE = 1200
FILL = 0.76  # share of the frame the product's longest side takes
ROOT = pathlib.Path(__file__).resolve().parents[1]
ALLOWED = ROOT / "public" / "assets" / "img" / "products"


def main():
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    from PIL import Image, ImageChops, ImageOps

    src, dest = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2]).resolve()
    if ALLOWED not in dest.parents or len(dest.relative_to(ALLOWED).parts) != 2:
        sys.exit(f"Destination must be public/assets/img/products/<slug>/<name>.webp or .jpg, not {sys.argv[2]}")
    if dest.suffix.lower() not in (".webp", ".jpg", ".jpeg"):
        sys.exit("Destination must end in .webp or .jpg")

    im = Image.open(src)
    im = ImageOps.exif_transpose(im)
    if im.mode in ("RGBA", "LA", "P"):
        rgba = im.convert("RGBA")
        flat = Image.new("RGB", rgba.size, (255, 255, 255))
        flat.paste(rgba, mask=rgba.split()[-1])
        im = flat
    im = im.convert("RGB")

    # Background colour: the median of the four corners.
    w, h = im.size
    corners = sorted(im.getpixel(p) for p in ((0, 0), (w - 1, 0), (0, h - 1), (w - 1, h - 1)))
    bg = corners[1]
    # Product box: everything that differs clearly from the background.
    diff = ImageChops.difference(im, Image.new("RGB", im.size, bg)).convert("L").point(lambda v: 255 if v > 24 else 0)
    box = diff.getbbox() or (0, 0, w, h)
    product = im.crop(box)

    side = round(max(product.size) / FILL)
    canvas = Image.new("RGB", (side, side), bg)
    canvas.paste(product, ((side - product.width) // 2, (side - product.height) // 2))
    canvas = canvas.resize((SIZE, SIZE), Image.LANCZOS)

    dest.parent.mkdir(parents=True, exist_ok=True)
    if dest.suffix.lower() == ".webp":
        canvas.save(dest, "WEBP", quality=82, method=6)
    else:
        canvas.save(dest, "JPEG", quality=84, optimize=True, progressive=True)
    kb = dest.stat().st_size // 1024
    print(f"Saved {dest.relative_to(ROOT)} ({SIZE}x{SIZE}, {kb} KB, background rgb{bg}). Use width=\"{SIZE}\" height=\"{SIZE}\".")


if __name__ == "__main__":
    main()
