"""Build the static login page and its integrity-checked application bundle."""
import argparse
import base64
import gzip
import hashlib
import html
import io
import json
import os
import re
import tempfile
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit

ROOT = Path(__file__).resolve().parents[1]
TOOLS = ROOT / "tools"
CODEC = ROOT / "assets" / "fflate.js"
BLOCK = r"(?:address|article|aside|blockquote|body|div|dl|dt|dd|fieldset|figure|figcaption|footer|form|h[1-6]|header|hr|li|main|nav|ol|p|section|table|thead|tbody|tfoot|tr|td|th|ul)"
NEXT_BLOCK = re.compile(r"</?" + BLOCK + r"(?=[\s>/])", re.I)
PREFORMATTED = {"pre", "code", "textarea", "svg", "math", "template"}


def local_asset(url, folder=ROOT):
    parts = urlsplit(url)
    if parts.scheme or parts.netloc or parts.path.startswith("/"):
        raise ValueError(f"Expected a local static asset: {url}")
    path = (folder / unquote(parts.path)).resolve()
    if not path.is_relative_to(ROOT):
        raise ValueError(f"Asset points outside the application: {url}")
    return path


class SourcePage(HTMLParser):
    """Capture exact source spans, including attributes and raw classic-script text."""
    def __init__(self, source):
        super().__init__(convert_charrefs=False)
        self.source = source
        self.lines = [0] + [m.end() for m in re.finditer("\n", source)]
        self.css = []
        self.scripts = []
        self.script_spans = []
        self.whitespace = []
        self.login_depth = 0
        self.login = None
        self.body_start = None
        self.body_end = None
        self.title = None
        self.active = None
        self.preserve_depth = 0
        self.previous_block_end = -1
        self.feed(source)
        self.close()

    def source_offset(self):
        line, col = self.getpos()
        return self.lines[line - 1] + col

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        start = self.source_offset()
        end = start + len(self.get_starttag_text())
        if tag in PREFORMATTED:
            self.preserve_depth += 1
        if NEXT_BLOCK.match(self.source, start):
            self.previous_block_end = end
        if tag == "body":
            self.body_start = end
        if attrs.get("id") == "loginScreen":
            if tag != "div" or self.login is not None or self.login_depth:
                raise ValueError("Expected one loginScreen div")
            self.login_start = start
            self.login_depth = 1
        elif self.login_depth and tag == "div":
            self.login_depth += 1
        if tag == "link" and "stylesheet" in (attrs.get("rel") or "").lower().split():
            if attrs.get("media", "all") != "all":
                raise ValueError("Media-specific stylesheets need an equivalent @media wrapper")
            self.css.append(("href", attrs["href"]))
        if tag in {"script", "style", "title"}:
            self.active = (start, end, attrs)

    def handle_endtag(self, tag):
        start = self.source_offset()
        end = self.source.index(">", start) + 1
        if tag in PREFORMATTED:
            self.preserve_depth -= 1
        if NEXT_BLOCK.match(self.source, start):
            self.previous_block_end = end
        if tag == "body":
            self.body_end = start
        if tag == "div" and self.login_depth:
            self.login_depth -= 1
            if self.login_depth == 0:
                self.login = (self.login_start, end)
        if tag not in {"script", "style", "title"}:
            return
        opening_start, content_start, attrs = self.active
        self.active = None
        content = self.source[content_start:start]
        if tag == "title":
            self.title = html.unescape(content.strip())
        elif tag == "style":
            if attrs.get("media", "all") != "all":
                raise ValueError("Media-specific inline styles need an equivalent @media wrapper")
            self.css.append(("inline", content))
        else:
            if (attrs.get("type") or "").lower() not in {"", "application/javascript", "text/javascript"} or any(k in attrs for k in ("async", "defer", "nomodule")):
                raise ValueError("Expected an ordered classic script")
            self.script_spans.append((opening_start, end))
            if "src" not in attrs:
                self.scripts.append(["", content])
                return
            path = local_asset(attrs["src"])
            if path == CODEC:
                self.scripts.append(None)
            else:
                self.scripts.append([path.relative_to(ROOT).as_posix(), path.read_text(encoding="utf-8")])

    def handle_startendtag(self, tag, attrs):
        self.handle_starttag(tag, attrs)
        if tag in PREFORMATTED:
            self.preserve_depth -= 1

    def handle_data(self, data):
        if self.preserve_depth or "\n" not in data or not data.isspace():
            return
        start = self.source_offset()
        end = start + len(data)
        if self.previous_block_end == start and NEXT_BLOCK.match(self.source, end):
            self.whitespace.append((start, end))

    def fragment(self, start, end, omit=()):
        spans = sorted(self.whitespace + list(omit))
        pieces = []
        cursor = start
        for a, b in spans:
            if a >= cursor and b <= end:
                pieces.append(self.source[cursor:a])
                cursor = b
        pieces.append(self.source[cursor:end])
        return "".join(pieces).strip()


FONT_URL = re.compile(r"""url\(\s*(['"]?)([^)'"]+?\.woff2(?:[?#][^)'"]*)?)\1\s*\)""", re.I)


def styles(page):
    blocks = []
    for kind, value in page.css:
        if kind == "inline":
            blocks.append(value)
            continue
        path = local_asset(value)
        if path == ROOT / "assets" / "icons.css":
            subset = path.with_name("platform-icons.css")
            if subset.is_file():
                path = subset
        css = path.read_text(encoding="utf-8")

        def embed_font(match):
            ref = match.group(2).strip()
            if ref.startswith("data:"):
                return match.group(0)
            data = local_asset(ref, path.parent).read_bytes()
            return "url(data:font/woff2;base64," + encode(data) + ")"

        blocks.append(FONT_URL.sub(embed_font, css))
    return "\n".join(blocks)


def encode(data):
    return base64.b64encode(data).decode("ascii")


def gzip_json(payload):
    raw = json.dumps(payload, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
    buf = io.BytesIO()
    with gzip.GzipFile(fileobj=buf, mode="wb", filename="", mtime=0, compresslevel=9) as stream:
        stream.write(raw)
    return encode(buf.getvalue())


RUNTIME = """(function () {
    if (window.__ctPlatformMounted) return;
    window.__ctPlatformMounted = true;
    try {
        /* __LICENSE__ */
        const namespace = {};
        (function (self, module, exports, define) {
__CODEC__
        })(namespace);
        const codec = namespace.fflate;
        const packed = Uint8Array.from(atob('__PAYLOAD__'), c => c.charCodeAt(0));
        const app = JSON.parse(codec.strFromU8(codec.gunzipSync(packed)));
        const anchor = document.getElementById('loginScreen');
        const style = document.createElement('style');
        style.textContent = app.css;
        document.head.appendChild(style);
        const template = document.createElement('template');
        template.innerHTML = app.markup;
        anchor.after(template.content);
        document.getElementById('startupStyle')?.remove();

        // Separate native classic scripts retain global declarations, inline handlers,
        // relative import resolution and the original module initialization order.
        let scriptError;
        function captureError(e) { scriptError = e.error || new Error(e.message); }
        window.addEventListener('error', captureError);
        try {
            for (const entry of app.scripts) {
                if (entry === null) {
                    window.fflate = codec;
                    continue;
                }
                const [name, code] = entry;
                const script = document.createElement('script');
                script.textContent = name ? code + '\\n//# sourceURL=' + new URL(name, document.baseURI).href : code;
                document.head.appendChild(script);
                script.remove();
                if (scriptError) throw scriptError;
            }
        } finally {
            window.removeEventListener('error', captureError);
        }
        window.__ctPlatformReady = true;
        window.dispatchEvent(new Event('ct-platform-ready'));
    } catch (error) {
        console.error('工作台加载失败', error);
        window.dispatchEvent(new CustomEvent('ct-platform-error', {detail:error}));
    }
}());
"""


def write_file(path, data):
    if path.is_file() and path.read_bytes() == data:
        return
    with tempfile.NamedTemporaryFile(dir=path.parent, delete=False) as temp:
        tmp_path = Path(temp.name)
        temp.write(data)
    try:
        os.replace(tmp_path, path)
    finally:
        tmp_path.unlink(missing_ok=True)


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--cdn-ref", default="", help="Full Git commit for the optional public CDN fallback")
    args = cli.parse_args()
    if args.cdn_ref and not re.fullmatch("[0-9a-fA-F]{40}", args.cdn_ref):
        cli.error("--cdn-ref must be a full 40-digit Git commit SHA")
    page = SourcePage((ROOT / "index.source.html").read_text(encoding="utf-8-sig"))
    if not page.title or not page.login or page.body_start is None or page.body_end is None or page.scripts.count(None) != 1:
        raise ValueError("Application source must contain a title, body, loginScreen and a single fflate script")
    payload = {
        "css": styles(page),
        "markup": page.fragment(page.body_start, page.body_end, [page.login, *page.script_spans]),
        "scripts": page.scripts,
    }
    runtime = RUNTIME.replace("__LICENSE__", (CODEC.parent / "LICENSE-fflate.txt").read_text(encoding="utf-8").strip())
    runtime = runtime.replace("__CODEC__", CODEC.read_text(encoding="utf-8").strip())
    runtime = runtime.replace("__PAYLOAD__", gzip_json(payload)).encode("utf-8")
    version = hashlib.sha256(runtime).hexdigest()[:16]
    variables = {
        "CACHE_HELPER": (TOOLS / "runtime-cache.js").read_text(encoding="utf-8").strip(),
        "TITLE": html.escape(page.title),
        "LOGIN": page.fragment(*page.login),
        "LOGIN_CSS": (ROOT / "assets" / "login.css").read_text(encoding="utf-8").strip(),
        "SRI": "sha384-" + encode(hashlib.sha384(runtime).digest()),
        "VERSION": version,
        "CDN_REF": args.cdn_ref.lower(),
    }
    shell = (TOOLS / "startup-shell.html").read_text(encoding="utf-8")
    for key in variables:
        if "{{" + key + "}}" not in shell:
            raise ValueError(f"Missing shell placeholder: {key}")
    entry = re.sub(r"\{\{([A-Z_]+)\}\}", lambda m: variables[m[1]], shell).encode("utf-8")
    write_file(ROOT / "platform-runtime.js", runtime)
    write_file(ROOT / "index.html", entry)
    print(f"Login {len(entry):,} bytes; runtime {len(runtime):,} bytes; version {version}")


if __name__ == "__main__":
    main()

