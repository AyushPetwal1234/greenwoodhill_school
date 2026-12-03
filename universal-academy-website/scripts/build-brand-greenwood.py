"""Build the brand files (public/brand) from Greenwood Hills School's crest.

The crest comes from the school's own site (../_source/greenwood/favicon.png, transparent). The wordmark is set
in Cinzel and the tagline in Montserrat (../_source/fonts). Every SVG keeps the viewBox of the file it replaces,
so components that size them do not change; the artwork inside is a 4x PNG embedded as a data URI, because an
SVG loaded through <img> cannot fetch an external image.
Run: python scripts/build-brand-greenwood.py
"""
import base64
import io
import os

from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
WEB = os.path.dirname(HERE)
ROOT = os.path.dirname(WEB)
CREST = os.path.join(ROOT, "_source", "greenwood", "favicon.png")
CINZEL = os.path.join(ROOT, "_source", "fonts", "Cinzel.ttf")
MONT = os.path.join(ROOT, "_source", "fonts", "Montserrat.ttf")
OUT = os.path.join(WEB, "public", "brand")
V2 = os.path.join(OUT, "v2")
SCALE = 4

CHARCOAL = (34, 52, 40, 255)  # deep green-charcoal, close to the crest's green
GREEN = (15, 90, 42, 255)
WHITE = (255, 255, 255, 255)
SOFT_WHITE = (255, 255, 255, 215)


def crest() -> Image.Image:
    im = Image.open(CREST).convert("RGBA")
    return im.crop(im.getbbox())


def font(path: str, size: float, weight: str) -> ImageFont.FreeTypeFont:
    f = ImageFont.truetype(path, round(size))
    f.set_variation_by_name(weight)
    return f


def fit_text(draw, text, path, weight, max_w, size):
    """Largest font size up to `size` at which `text` fits `max_w`."""
    while size > 6:
        f = font(path, size, weight)
        if draw.textlength(text, font=f) <= max_w:
            return f
        size -= 1
    return font(path, size, weight)


def paste_crest(canvas: Image.Image, box) -> None:
    x0, y0, x1, y1 = box
    c = crest()
    s = min((x1 - x0) / c.width, (y1 - y0) / c.height)
    c = c.resize((round(c.width * s), round(c.height * s)), Image.LANCZOS)
    canvas.alpha_composite(c, (round(x0 + (x1 - x0 - c.width) / 2), round(y0 + (y1 - y0 - c.height) / 2)))


def mono(im: Image.Image, colour=(0, 0, 0, 255)) -> Image.Image:
    solid = Image.new("RGBA", im.size, colour)
    solid.putalpha(im.getchannel("A"))
    return solid


def lockup(w, h, stacked: bool, tagline: bool, light: bool) -> Image.Image:
    W, H = w * SCALE, h * SCALE
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    ink = WHITE if light else CHARCOAL
    sub = SOFT_WHITE if light else GREEN
    if not stacked:
        band = min(h, 177) * SCALE  # the mark and wordmark share this band; a tagline goes below it
        paste_crest(im, (0, 0, band * 0.98, band))
        x = band * 1.1
        tw = W - x
        f1 = fit_text(d, "GREENWOOD HILLS", CINZEL, "Bold", tw, band * 0.25)
        f2 = fit_text(d, "SCHOOL", CINZEL, "Bold", tw, band * 0.3)
        f3 = fit_text(d, "DEHRADUN", CINZEL, "Regular", tw * 0.62, band * 0.16)
        y = band * 0.1
        d.text((x, y), "GREENWOOD HILLS", font=f1, fill=ink)
        y += f1.size * 1.1
        d.text((x, y), "SCHOOL", font=f2, fill=ink)
        y += f2.size * 1.12
        d.text((x, y), "DEHRADUN", font=f3, fill=sub)
        if tagline:
            ft = fit_text(d, "DEDICATED TO EXCELLENCE", MONT, "Medium", W * 0.9, 24 * SCALE)
            d.text((0, H - ft.size * 1.25), "DEDICATED TO EXCELLENCE", font=ft, fill=ink)
    else:
        base = 338 * SCALE  # the stacked frame without a tagline
        paste_crest(im, (0, 0, W, base * 0.6))
        y = base * 0.64
        for text, path, weight, size, colour in (
            ("GREENWOOD HILLS", CINZEL, "Bold", 34, ink),
            ("SCHOOL", CINZEL, "Bold", 34, ink),
            ("DEHRADUN", CINZEL, "Regular", 22, sub),
        ):
            f = fit_text(d, text, path, weight, W * 0.98, size * SCALE)
            tw = d.textlength(text, font=f)
            d.text(((W - tw) / 2, y), text, font=f, fill=colour)
            y += f.size * 1.18
        if tagline:
            ft = fit_text(d, "DEDICATED TO EXCELLENCE", MONT, "Medium", W * 0.9, 15 * SCALE)
            tw = d.textlength("DEDICATED TO EXCELLENCE", font=ft)
            d.text(((W - tw) / 2, H - ft.size * 1.35), "DEDICATED TO EXCELLENCE", font=ft, fill=ink)
    return im


def monogram(light: bool) -> Image.Image:
    """'GHS' over the crest, in the 161 x 246 frame the old 'UAD' file used."""
    W, H = 161 * SCALE, 246 * SCALE
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    f = fit_text(d, "GHS", CINZEL, "Bold", W, 60 * SCALE)
    tw = d.textlength("GHS", font=f)
    d.text(((W - tw) / 2, 0), "GHS", font=f, fill=WHITE if light else CHARCOAL)
    paste_crest(im, (0, 69 * SCALE, W, H))
    return im


def png_bytes(im: Image.Image) -> bytes:
    b = io.BytesIO()
    im.save(b, "PNG", optimize=True)
    return b.getvalue()


def write_svg(name: str, im: Image.Image, w: int, h: int, label: str) -> None:
    # Embed at 2x to keep files small; that is still sharp at the sizes the site shows them.
    small = im.resize((w * 2, h * 2), Image.LANCZOS)
    data = base64.b64encode(png_bytes(small)).decode()
    svg = (
        f'<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 {w} {h}" '
        f'width="{w}" height="{h}" role="img" aria-label="{label}"><title>{label}</title>'
        f'<image width="{w}" height="{h}" href="data:image/png;base64,{data}" xlink:href="data:image/png;base64,{data}"/></svg>\n'
    )
    with open(os.path.join(V2, name), "w", encoding="utf-8") as fh:
        fh.write(svg)


def save_png(path: str, im: Image.Image, size) -> None:
    im.resize(size, Image.LANCZOS).save(path, "PNG", optimize=True)


def main() -> None:
    name = "Greenwood Hills School"
    # Crest, 161 x 177 frame.
    mark = Image.new("RGBA", (161 * SCALE, 177 * SCALE), (0, 0, 0, 0))
    paste_crest(mark, (0, 0, mark.width, mark.height))
    write_svg("mark.svg", mark, 161, 177, f"{name} crest")
    write_svg("mark-mono.svg", mono(mark), 161, 177, f"{name} crest")
    save_png(os.path.join(V2, "mark@2x.png"), mark, (322, 354))

    for fname, w, h, stacked, tag, light in (
        ("lockup-horizontal", 544, 177, False, False, False),
        ("lockup-horizontal-tagline", 544, 216, False, True, False),
        ("lockup-horizontal-light", 544, 177, False, False, True),
        ("lockup-stacked", 314, 338, True, False, False),
        ("lockup-stacked-tagline", 314, 368, True, True, False),
        ("lockup-stacked-light", 314, 338, True, False, True),
    ):
        im = lockup(w, h, stacked, tag, light)
        write_svg(f"{fname}.svg", im, w, h, name)
        if not light:
            save_png(os.path.join(V2, f"{fname}@2x.png"), im, (w * 2, h * 2))

    for fname, light in (("uad", False), ("uad-light", True)):
        im = monogram(light)
        write_svg(f"{fname}.svg", im, 161, 246, f"GHS, {name}")
        if not light:
            save_png(os.path.join(V2, "uad@2x.png"), im, (322, 492))

    icon = Image.new("RGBA", (512, 512), (0, 0, 0, 0))
    paste_crest(icon, (24, 24, 488, 488))
    icon.save(os.path.join(V2, "icon.png"), "PNG", optimize=True)

    # Legacy files: crest (168 x 175) and the wide lockup (697 x 175), at 3x.
    c = Image.new("RGBA", (168 * 3, 175 * 3), (0, 0, 0, 0))
    paste_crest(c, (0, 0, c.width, c.height))
    c.save(os.path.join(OUT, "crest.png"), "PNG", optimize=True)
    wide = lockup(697, 175, False, False, False)
    save_png(os.path.join(OUT, "logo-lockup.png"), wide, (697 * 3, 175 * 3))
    print("brand files written")


if __name__ == "__main__":
    main()
