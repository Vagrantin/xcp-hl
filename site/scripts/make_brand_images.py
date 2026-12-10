#!/usr/bin/env python3
"""Generate the share card and favicon set from the XCP-HL wordmark.

Usage: python3 site/scripts/make_brand_images.py
Needs Pillow. Source: static/images/xcp-hl-logo.png. Outputs are committed.

Names match Hextra's defaults so ours shadow the theme's hexagon icons.
"""
import base64
import io
import pathlib

from PIL import Image, ImageDraw

STATIC = pathlib.Path(__file__).resolve().parent.parent / 'static'
LOGO = STATIC / 'images' / 'xcp-hl-logo.png'
BACKGROUND = (17, 17, 17, 255)  # Hextra's dark page background


def logo_at(width):
    logo = Image.open(LOGO).convert('RGBA')
    height = round(logo.height * width / logo.width)
    return logo.resize((width, height), Image.LANCZOS)


def canvas(width, height, radius=0):
    image = Image.new('RGBA', (width, height), (0, 0, 0, 0))
    ImageDraw.Draw(image).rounded_rectangle(
        (0, 0, width - 1, height - 1), radius=radius, fill=BACKGROUND)
    return image


def compose(width, height, logo_width, radius=0):
    image = canvas(width, height, radius)
    logo = logo_at(logo_width)
    image.alpha_composite(logo, ((width - logo.width) // 2, (height - logo.height) // 2))
    return image


def square(size, radius_ratio):
    return compose(size, size, round(size * 0.86), round(size * radius_ratio))


def png_bytes(image):
    out = io.BytesIO()
    image.save(out, 'PNG', optimize=True)
    return out.getvalue()


def main():
    # Open Graph / Twitter card, 1200x630. The logo fits the centre square for square-cropping apps.
    compose(1200, 630, 580).convert('RGB').save(STATIC / 'images' / 'og-image.png', optimize=True)

    # Touch and Android icons: full-bleed squares, the platform rounds them itself.
    square(180, 0).convert('RGB').save(STATIC / 'apple-touch-icon.png', optimize=True)
    for size in (192, 512):
        square(size, 0).convert('RGB').save(STATIC / f'android-chrome-{size}x{size}.png', optimize=True)

    # Browser-tab icons: a rounded dark tile keeps the white logo visible on any tab bar.
    for size in (16, 32):
        square(size, 0.18).save(STATIC / f'favicon-{size}x{size}.png', optimize=True)
    square(256, 0.18).save(STATIC / 'favicon.ico', sizes=[(16, 16), (32, 32), (48, 48), (256, 256)])

    # favicon.svg wraps a raster tile: there is no vector master of the logo yet.
    data = base64.b64encode(png_bytes(square(192, 0.18))).decode()
    (STATIC / 'favicon.svg').write_text(
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 192 192" width="192" height="192">'
        f'<image width="192" height="192" href="data:image/png;base64,{data}"/></svg>\n')


if __name__ == '__main__':
    main()
