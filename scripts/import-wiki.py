import argparse
import json
import os
import tempfile
import textwrap
from pathlib import Path

from bs4 import BeautifulSoup
from libzim.reader import Archive


APP_DATA = Path(os.environ.get("LOCALAPPDATA") or Path.home()) / "JunimoAssistant"
MAX_PASSAGE = 1000
HEADINGS = {"h2", "h3", "h4", "h5", "h6"}
EXCLUDED_NAMESPACES = {"category", "file", "help", "mediawiki", "special", "stardew valley wiki", "talk", "template", "user"}


def passages(html):
    article = BeautifulSoup(html, "html.parser").select_one("#mw-content-text .mw-parser-output")
    if article is None:
        return

    for element in article.select("script, style, .toc, .navbox, .mw-editsection, sup.reference, .reflist, .noprint"):
        if not element.decomposed:
            element.decompose()

    heading = "Overview"
    lines = []
    size = 0
    for block in article.find_all([*HEADINGS, "p", "li", "tr", "dt", "dd"]):
        if block.find_parent(["li", "tr", "dd"]):
            continue
        if block.name in HEADINGS:
            if lines:
                yield heading, "\n".join(lines)
            heading = block.get_text(" ", strip=True)
            lines, size = [], 0
            continue
        if block.name == "tr":
            cells = [cell.get_text(" ", strip=True) for cell in block.find_all(["td", "th"], recursive=False)]
            text = " | ".join(cell for cell in cells if cell)
        else:
            text = block.get_text(" ", strip=True)
        text = " ".join(text.split())
        if not text or heading.lower() in {"references", "external links", "navigation"}:
            continue
        for line in textwrap.wrap(text, MAX_PASSAGE):
            if lines and size + len(line) + 1 > MAX_PASSAGE:
                yield heading, "\n".join(lines)
                lines, size = [], 0
            lines.append(line)
            size += len(line) + 1
    if lines:
        yield heading, "\n".join(lines)


def import_archive(source, output):
    archive = Archive(str(source))
    title = archive.get_metadata("Title").decode()
    if title != "Stardew Valley Wiki" or archive.get_metadata("Language").decode() != "eng":
        raise ValueError("Use an English Stardew Valley Wiki archive from Kiwix.")

    documents = []
    articles = 0
    for entry in archive:
        name = entry.title
        namespace, separator, _ = name.casefold().partition(":")
        if entry.is_redirect or (separator and (namespace in EXCLUDED_NAMESPACES or namespace.endswith(" talk"))):
            continue
        item = entry.get_item()
        if not name or not item.mimetype.startswith("text/html"):
            continue
        sections = [{"title": name, "heading": heading, "text": text}
                    for heading, text in passages(bytes(item.content).decode("utf-8", errors="replace"))]
        if sections:
            articles += 1
            documents.extend(sections)

    if not documents:
        raise ValueError("This archive does not contain readable wiki articles.")
    data = {"version": 1, "date": archive.get_metadata("Date").decode(), "articles": articles, "documents": documents}
    output.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(mode="w", encoding="utf-8", dir=output.parent, delete=False) as temp:
        temporary_path = Path(temp.name)
        try:
            json.dump(data, temp, ensure_ascii=False, separators=(",", ":"))
            temp.close()
            temporary_path.replace(output)
        finally:
            temporary_path.unlink(missing_ok=True)
    print(f"Indexed {articles:,} articles and {len(documents):,} passages from {data['date']} in {output}.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Import an offline Stardew Valley Wiki archive for Junimo.")
    parser.add_argument("archive", type=Path, help="Kiwix .zim file")
    parser.add_argument("--output", type=Path, default=APP_DATA / "wiki-index.json")
    options = parser.parse_args()
    import_archive(options.archive, options.output)
