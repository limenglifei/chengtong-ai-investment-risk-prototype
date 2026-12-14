"""Build the site's icon subset with Python 3.12, fontTools 4.59.2 and Brotli 1.1.0.

From the project root, run: python tools/build_icons.py
Copyright and license details for the upstream font are in assets/LICENSE-fontawesome.txt.
"""

import argparse
import re
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont


ROOT = Path(__file__).resolve().parents[1]
ICONS = re.compile(r'(?P<selectors>(?:\.fa-[\w-]+,)*\.fa-[\w-]+)\{--fa:"\\(?P<hex>[0-9a-fA-F]+)"\}')
PREFIXED = re.compile(r'(?<![\w-])fa-([a-z0-9-]+)')
LITERAL = re.compile(r"""(?P<quote>['"`])(?P<name>[a-z0-9-]+)(?P=quote)""")
FAMILY = "Investment Platform Icons"


def referenced_names(paths):
    names = set()
    for path in paths:
        text = path.read_text(encoding="utf-8-sig")
        if path.suffix == ".html":
            text = re.sub(r"<style\b[^>]*>.*?</style\s*>", "", text, flags=re.I | re.S)
            if "fa-" not in text:
                continue
        names.update(PREFIXED.findall(text))
        # Reader profiles and permission menus construct fa- classes from these literals.
        names.update(match["name"] for match in LITERAL.finditer(text))
    return names


def set_subset_metadata(font, license_text):
    # The original family name is reserved by the upstream Open Font License.
    replacements = {
        1: FAMILY, 2: "Solid", 3: "InvestmentPlatformIcons-Solid-1",
        4: FAMILY + " Solid", 6: "InvestmentPlatformIcons-Solid",
        16: FAMILY, 17: "Solid", 18: FAMILY + " Solid",
        21: FAMILY, 22: "Solid", 25: "InvestmentPlatformIcons",
    }
    for record in font["name"].names:
        if record.nameID in replacements:
            record.string = replacements[record.nameID].encode(record.getEncoding())
    # Keep the license with the font when it is embedded in standalone HTML.
    font["name"].setName(license_text, 13, 3, 1, 0x409)
    font["name"].setName("https://openfontlicense.org/open-font-license-official-text/", 14, 3, 1, 0x409)


def build(html_paths):
    assets = ROOT / "assets"
    # The public index and runtime bundle are generated from authoring files.
    # The other HTML entry is a legacy redirect without application controls.
    authoring_page = ROOT / "index.source.html"
    sources = (html_paths or [authoring_page if authoring_page.exists() else ROOT / "index.html"])
    sources += [path for path in ROOT.glob("*.js") if path.name != "platform-runtime.js"]
    names = referenced_names(sources)
    original_css = (assets / "icons.css").read_text(encoding="utf-8")
    if len(list(ICONS.finditer(original_css))) != original_css.count("{--fa:"):
        raise ValueError("The upstream icon CSS mapping changed; check it before generating a subset.")
    codepoints = set()

    def select_rule(match):
        aliases = [selector.removeprefix(".fa-") for selector in match["selectors"].split(",")]
        if names.isdisjoint(aliases):
            return ""
        codepoints.add(int(match["hex"], 16))
        return match.group(0)

    css = ICONS.sub(select_rule, original_css)
    if not codepoints:
        raise ValueError("No source icons matched.")
    css = css.replace('"Font Awesome 6 Free"', f'"{FAMILY}"')
    css = css.replace("font-display:block", "font-display:swap").replace(
        "url(fa-solid-900.woff2)", "url(platform-icons.woff2)"
    )

    with TTFont(assets / "fa-solid-900.woff2", recalcTimestamp=False) as font:
        missing = codepoints.difference(font.getBestCmap())
        if missing:
            raise ValueError(f"Icon CSS refers to missing glyphs: {sorted(missing)}")
        options = subset.Options()
        options.name_IDs = ["*"]
        options.name_languages = ["*"]
        options.name_legacy = True
        processor = subset.Subsetter(options=options)
        processor.populate(unicodes=codepoints)
        processor.subset(font)
        upstream_license = (assets / "LICENSE-fontawesome.txt").read_text(encoding="utf-8")
        font_section = upstream_license.split("# Fonts: SIL OFL 1.1 License", 1)[1].split(
            "--------------------------------------------------------------------------------", 1
        )[0]
        license_text = font_section[font_section.index("Copyright (c)") :].strip()
        set_subset_metadata(font, license_text)
        font.save(assets / "platform-icons.woff2")
    (assets / "platform-icons.css").write_bytes(css.encode("utf-8"))
    print(f"Built {len(codepoints)} glyphs in {len(css.encode('utf-8'))} CSS bytes and "
          f"{(assets / 'platform-icons.woff2').stat().st_size} WOFF2 bytes.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--html", type=Path, action="append",
                        help="Optional authoring HTML input, repeat to include multiple files.")
    build(parser.parse_args().html)
