"""Run before each commit: tags every file in index.html with a hash of its content,
so browsers never mix a new page with old saved files."""
import hashlib
import re

page = open("index.html", encoding="utf8").read()
for name in ("style.css", "script.js", "card.webp", "card-portrait.webp", "music.mp3", "paper.mp3", "delivery.mp3"):
    # Hash with LF line endings so Windows and GitHub copies agree.
    data = open(name, "rb").read()
    if not name.endswith((".webp", ".mp3")):
        data = data.replace(b"\r\n", b"\n")
    tag = hashlib.sha256(data).hexdigest()[:8]
    page, count = re.subn(rf'"{re.escape(name)}(\?v=\w+)?"', f'"{name}?v={tag}"', page)
    assert count, name
open("index.html", "w", encoding="utf8", newline="\n").write(page)
