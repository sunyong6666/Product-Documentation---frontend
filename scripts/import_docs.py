"""Compile local Sphinx toctrees and Markdown into static, read-only assets."""
from __future__ import annotations

import json
import re
import shutil
from html import escape
from pathlib import Path
from urllib.parse import quote, unquote, urlsplit

from markdown_it import MarkdownIt
from markdown_it.renderer import RendererHTML
from PIL import Image
from pygments import highlight
from pygments.formatters import HtmlFormatter
from pygments.lexers import CppLexer, PythonLexer

BASE = Path(__file__).resolve().parents[1]
MEDIA = BASE / "public" / "manuals"
DATA = BASE / "src" / "generated"
FORMATTER = HtmlFormatter(nowrap=True)
ID = re.compile(r"^[a-z0-9][a-z0-9_-]*$")


def slug(text):
    return re.sub(r"[^\w-]+", "-", text.casefold()).strip("-") or "section"


def confined(folder, item):
    path = item.resolve()
    if not path.is_relative_to(folder):
        raise ValueError(f"Reference outside product folder: {item}")
    return path


def toctree(index):
    lines = index.read_text(encoding="utf-8-sig").splitlines()
    title = next(line.strip() for line in lines if line.strip())
    items = []
    active = False
    for line in lines:
        value = line.strip()
        if value == ".. toctree::":
            active = True
        elif active and value:
            if not line.startswith((" ", "\t")):
                active = False
            elif not value.startswith(":"):
                path = re.sub(r"^.*<(.+)>$", r"\1", value)
                if not path.endswith((".rst", ".md")):
                    path += ".rst"
                items.append(index.parent / path)
    if not items:
        raise ValueError(f"Empty toctree: {index}")
    return title, items


def normalize(source):
    """Fix known formatting artifacts in exported prose, keeping fences intact."""
    def emphasis(match):
        text = match.group(1)
        left = " " if text.startswith(" ") and match.start() and match.string[match.start()-1].isalnum() else ""
        right = " " if text.endswith(" ") and match.string[match.end():match.end()+1].isalnum() else ""
        return left + "**" + text.strip() + "**" + right

    blocks = re.split(r"(^[ \t]*\x60{3,}[^\n]*\n.*?^[ \t]*\x60{3,}[ \t]*$)", source, flags=re.M | re.S)
    for i in range(0, len(blocks), 2):
        s = re.sub(r"</?font\b[^>]*>", "", blocks[i], flags=re.I)
        s = re.sub(r"_\*\*\s*\*\*_", "", s)
        s = re.sub(r"^#+[ \t]*$", "", s, flags=re.M)
        s = re.sub(r"^> #{2,6} ", "> ", s, flags=re.M)
        s = s.replace("、``0x", "`, `0x")
        s = s.replace("![]((img/", "![](img/").replace("_***Note: **_", "**Note:** ")
        s = re.sub(r"\*\*([^*\n]+?)\*\*", emphasis, s)
        blocks[i] = s
    return re.sub(r"^\s*\\?#(?!#)[ \t]*", "# ", "".join(blocks), count=1)


def content(tokens):
    return "".join(t.content for t in tokens if t.type in ("text", "code_inline", "softbreak"))


class Renderer(RendererHTML):
    def text(self, tokens, idx, options, env):
        value = super().text(tokens, idx, options, env)
        return re.sub(r"&lt;br\s*/?&gt;", "<br>", value, flags=re.I)

    def image(self, tokens, idx, options, env):
        token = tokens[idx]
        src = token.attrGet("src")
        if "upload_image" in env:
            return env["upload_image"](src, content(token.children or []))
        path = env["cfg"].get("imageOverrides", {}).get(src, src)
        if urlsplit(path).scheme or path.startswith("//"):
            raise ValueError(f"Map remote image to a local file: {src}")
        source = confined(env["root"], env["file"].parent / unquote(path))
        if not source.suffix:
            source = confined(env["root"], source.with_suffix(".png"))
        if source.suffix.lower() not in {".png", ".gif", ".jpg", ".jpeg", ".webp", ".bmp"}:
            raise ValueError(f"Unsupported image: {source}")
        if not source.is_file():
            print(f'WARNING: Missing image {env["file"].name} -> {source.name}')
            return f'<span class="missing" lang="zh-CN">原文缺少图片 · {escape(source.name)}</span>'
        dest = Path(env["cfg"]["id"]) / source.relative_to(env["root"])
        dest_file = env["out"] / dest
        if dest_file not in env["assets"]:
            with Image.open(source) as img:
                env["assets"][dest_file] = img.size
            dest_file.parent.mkdir(parents=True, exist_ok=True)
            if not dest_file.exists() or source.stat().st_mtime_ns != dest_file.stat().st_mtime_ns or source.stat().st_size != dest_file.stat().st_size:
                shutil.copy2(source, dest_file)
        width, height = env["assets"][dest_file]
        alt = content(token.children or []) or f'{env["title"]} · {source.stem}'
        url = f'./manuals/{quote(dest.as_posix())}'
        return (f'<img src="{url}" width="{width}" height="{height}" alt="{escape(alt)}" '
                'loading="lazy" decoding="async" tabindex="0" role="button" aria-haspopup="dialog">')

    def link_open(self, tokens, idx, options, env):
        raw = tokens[idx].attrGet("href")
        parsed = urlsplit(raw)
        if parsed.scheme in ("https", "http") and parsed.hostname:
            return f'<a href="{escape(raw)}" target="_blank" rel="noopener noreferrer">'
        if env.get("upload_image") and not raw.startswith("#"):
            raise ValueError("Use an HTTPS link or a local heading")
        if not parsed.scheme and not parsed.netloc:
            target = (env["file"].parent / unquote(parsed.path)).resolve() if parsed.path else env["file"]
            page = env["routes"].get(target)
            if page:
                suffix = "/" + quote(slug(unquote(parsed.fragment))) if parsed.fragment else ""
                return f'<a href="{page}{suffix}">'
        raise ValueError(f'Unsupported or broken link in {env["file"]}: {raw}')

    def fence(self, tokens, idx, options, env):
        token = tokens[idx]
        language = token.info.strip().lower()
        lexer = {"cpp": CppLexer, "python": PythonLexer}.get(language)
        body = highlight(token.content, lexer(), FORMATTER) if lexer else escape(token.content)
        label = {"cpp": "C++", "python": "Python"}.get(language, "Text")
        return (f'<div class="code-block"><div><span>{label}</span>'
                '<button type="button" lang="zh-CN" data-copy>复制代码</button></div>'
                f'<pre><code>{body}</code></pre></div>\n')

    code_block = fence


def export_comment(state, silent):
    # Hide export annotations without enabling raw HTML or touching code spans.
    if not state.src.startswith("<!--", state.pos):
        return False
    end = state.src.find("-->", state.pos + 4, state.posMax)
    if end == -1:
        return False
    state.pos = end + 3
    return True


MD = MarkdownIt("commonmark", {"html": False}, renderer_cls=Renderer).enable(["table", "strikethrough"])
MD.inline.ruler.before("html_inline", "export_comment", export_comment)


def render_article(source, env):
    tokens = MD.parse(normalize(source))
    if not tokens or tokens[0].type != "heading_open" or tokens[0].tag != "h1":
        raise ValueError(f'Missing article title: {env["file"]}')
    title = env["title"] = content(tokens[1].children).strip()
    tokens = tokens[3:]
    headings, sections, used = [], [{"id": "", "title": title, "text": ""}], set()
    for i, token in enumerate(tokens):
        if token.type == "heading_open":
            label = content(tokens[i+1].children).strip()
            base = anchor = slug(label)
            counter = 1
            while anchor in used:
                counter += 1
                anchor = f"{base}-{counter}"
            used.add(anchor)
            token.attrSet("id", anchor)
            headings.append({"level": int(token.tag[1]), "title": label, "id": anchor})
            sections.append({"title": label, "id": anchor, "text": ""})
        elif token.type == "inline" and tokens[i-1].type != "heading_open":
            sections[-1]["text"] += " " + content(token.children)
        elif token.type in ("fence", "code_block"):
            sections[-1]["text"] += " " + token.content
    for section in sections:
        section["text"] = " ".join(section["text"].split())
    html = MD.renderer.render(tokens, MD.options, env)
    html = html.replace("<table>", '<div class="table-scroll" tabindex="0"><table>').replace("</table>", "</table></div>")
    return {"title": title, "headings": headings, "sections": sections, "html": html}


def compile_product(cfg, out, assets, sources=None):
    entry = (BASE / cfg["entry"]).resolve(strict=True)
    root = entry.parent
    routes, pages, seen = {}, [], set()

    def visit(path, parents):
        file = confined(root, path)
        if file in seen:
            raise ValueError(f"Duplicate entry or cycle: {file}")
        seen.add(file)
        if file.suffix == ".rst":
            title, children = toctree(file)
            label = cfg.get("groups", {}).get(file.parent.name, title)
            group = [] if file == entry else parents + [label]
            nodes = [visit(item, group) for item in children]
            return {"label": label, "en": title, "children": nodes}
        relative = file.relative_to(root).as_posix()
        aliases = cfg.get("pages", {})
        key, label = aliases.get(relative, aliases.get(file.stem, [file.stem.lower(), ""]))
        route = f'#/docs/{cfg["id"]}/{key}'
        if not ID.fullmatch(key) or route in routes.values():
            raise ValueError(f"Invalid or duplicate article ID: {key}")
        routes[file] = route
        page = {"id": key, "label": label, "path": route, "parents": parents}
        pages.append(page)
        return {"id": key}

    tree = visit(entry, [])["children"]
    for file, page in zip(routes, pages, strict=True):
        env = dict(file=file, cfg=cfg, routes=routes, root=root, out=out, assets=assets)
        source = file.read_text(encoding="utf-8-sig")
        if sources is not None:
            sources[page["id"]] = source
        page.update(render_article(source, env))
        page["label"] = page["label"] or page["title"]
    product = {k: v for k, v in cfg.items() if k not in ("entry", "pages", "groups", "imageOverrides")}
    product.update(tree=tree, pages=pages)
    return product


def generate():
    config = json.loads((BASE / "catalog.json").read_text(encoding="utf-8"))
    ids = [item["id"] for item in config]
    if not ids or len(ids) != len(set(ids)) or not all(ID.fullmatch(k) for k in ids):
        raise ValueError("Product IDs must be present, valid and unique")
    assets = {}
    sources = {key: {} for key in ids}
    products = [compile_product(cfg, MEDIA, assets, sources[cfg["id"]]) for cfg in config]
    DATA.mkdir(parents=True, exist_ok=True)
    (DATA / "sources.json").write_text(json.dumps(sources, ensure_ascii=False), encoding="utf-8")
    # Only delete obsolete generated media tracked by our previous import.
    manifest = DATA / "media.json"
    names = sorted(p.relative_to(MEDIA).as_posix() for p in assets)
    if manifest.exists():
        obsolete = set(json.loads(manifest.read_text(encoding="utf-8"))) - set(names)
        for name in obsolete:
            confined(MEDIA.resolve(), MEDIA / name).unlink(missing_ok=True)
    manifest.write_text(json.dumps(names), encoding="utf-8")
    (DATA / "catalog.json").write_text(json.dumps(products, ensure_ascii=False), encoding="utf-8")
    (BASE / "public" / "offline.js").write_text("window.offlineManuals=" + json.dumps(products), encoding="utf-8")
    print(f'Compiled {len(products)} product(s), {sum(len(p["pages"]) for p in products)} articles, {len(assets)} images.')


if __name__ == "__main__":
    generate()
