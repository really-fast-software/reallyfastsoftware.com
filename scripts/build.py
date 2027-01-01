#!/usr/bin/env python3
"""Stage reallyfastsoftware.com into ./public with zero-round-trip critical CSS,
inline SVG favicon, content-hashed site.js, and cache-busted AVIF/WebP assets.
"""
from __future__ import annotations

import hashlib
import re
import shutil
import urllib.parse
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "public"


def sha8(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()[:8]


def minify_css(css: str) -> str:
    # Strip block comments, collapse whitespace, keep tokens/strings valid.
    css = re.sub(r"/\*.*?\*/", "", css, flags=re.S)
    out: list[str] = []
    in_str: str | None = None
    i = 0
    n = len(css)
    while i < n:
        ch = css[i]
        if in_str:
            out.append(ch)
            if ch == "\\" and i + 1 < n:
                out.append(css[i + 1])
                i += 2
                continue
            if ch == in_str:
                in_str = None
            i += 1
            continue
        if ch in ('"', "'"):
            in_str = ch
            out.append(ch)
            i += 1
            continue
        if ch.isspace():
            if out and out[-1] not in " \t\n\r{}:;,>+~(":
                out.append(" ")
            i += 1
            continue
        if ch in "{}:;,>" and out and out[-1] == " ":
            out.pop()
        if ch == "}" and out and out[-1] == ";":
            out.pop()
        out.append(ch)
        i += 1
    return "".join(out).strip()


def build_asset_versions(assets_dir: Path) -> dict[str, str]:
    versions: dict[str, str] = {}
    for p in sorted(assets_dir.iterdir()):
        if p.is_file() and p.suffix in {".avif", ".webp"}:
            versions[f"/assets/{p.name}"] = sha8(p.read_bytes())
    return versions


def transform_html(
    html: str,
    inlined_css: str,
    favicon_uri: str,
    js_filename: str,
    asset_versions: dict[str, str],
) -> str:
    # 1. Replace external tokens.css + styles.css links with single inline <style>.
    css_pair = re.compile(
        r'[ \t]*<link rel="stylesheet" href="/tokens\.css">\s*'
        r'<link rel="stylesheet" href="/styles\.css">',
    )
    if not css_pair.search(html):
        raise ValueError("Expected tokens.css + styles.css stylesheet pair in HTML")
    html = css_pair.sub(lambda _: f"  <style>{inlined_css}</style>", html, count=1)

    # 2. Inline favicon.svg as data URI (zero extra request).
    html = html.replace(
        '<link rel="icon" type="image/svg+xml" href="/assets/favicon.svg">',
        f'<link rel="icon" type="image/svg+xml" href="{favicon_uri}">',
    )

    # 3. Point to content-hashed immutable site.<hash>.js.
    html = html.replace('src="/site.js"', f'src="/{js_filename}"')

    # 4. Append immutable ?v=<hash> cache-busters to AVIF/WebP asset URLs.
    def bust(match: re.Match[str]) -> str:
        path = match.group(0)
        ver = asset_versions.get(path)
        return f"{path}?v={ver}" if ver else path

    html = re.sub(r"/assets/[a-zA-Z0-9._-]+\.(?:avif|webp)", bust, html)
    return html


def main() -> None:
    if OUT.exists():
        shutil.rmtree(OUT)
    (OUT / "how-it-works").mkdir(parents=True)
    (OUT / "layout").mkdir(parents=True)
    (OUT / "pdf" / "privacy").mkdir(parents=True)
    (OUT / "pdf" / "support").mkdir(parents=True)

    tokens_css = (ROOT / "tokens.css").read_text(encoding="utf-8")
    styles_css = (ROOT / "styles.css").read_text(encoding="utf-8")
    inlined_css = minify_css(tokens_css + "\n" + styles_css)

    favicon_svg = (ROOT / "assets" / "favicon.svg").read_text(encoding="utf-8").strip()
    favicon_uri = "data:image/svg+xml," + urllib.parse.quote(favicon_svg, safe="=:/'\"")

    js_bytes = (ROOT / "site.js").read_bytes()
    js_hash = sha8(js_bytes)
    js_filename = f"site.{js_hash}.js"
    (OUT / js_filename).write_bytes(js_bytes)

    shutil.copytree(ROOT / "assets", OUT / "assets")
    asset_versions = build_asset_versions(ROOT / "assets")

    for rel in (
        "index.html",
        "how-it-works/index.html",
        "layout/index.html",
        "pdf/index.html",
        "pdf/privacy/index.html",
        "pdf/support/index.html",
    ):
        raw = (ROOT / rel).read_text(encoding="utf-8")
        built = transform_html(raw, inlined_css, favicon_uri, js_filename, asset_versions)
        (OUT / rel).write_text(built, encoding="utf-8")

    for name in ("llms.txt", "llms-full.txt", "robots.txt", "sitemap.xml", "_headers"):
        shutil.copy2(ROOT / name, OUT / name)
    for name in ("latest.json", "install.sh"):
        shutil.copy2(ROOT / "layout" / name, OUT / "layout" / name)
    shutil.copy2(ROOT / "pdf" / "install.sh", OUT / "pdf" / "install.sh")

    css_kb = len(inlined_css.encode("utf-8")) / 1024
    print(f"staged public/: inline CSS={css_kb:.1f} KiB, js=/{js_filename}, hashed assets={len(asset_versions)}")


if __name__ == "__main__":
    main()
