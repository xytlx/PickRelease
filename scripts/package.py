"""Create an offline HTML file, unpacked-extension ZIP and source ZIP."""
import hashlib
import json
from pathlib import Path
import subprocess
import sys
from zipfile import ZipFile, ZIP_DEFLATED

root = Path(__file__).resolve().parents[1]


def git(*args):
    return subprocess.check_output(["git", *args], cwd=root)


if len(sys.argv) != 2 or git("status", "--porcelain"):
    sys.exit("Use a clean checkout and pass a new output directory.")
subprocess.run(["node", "scripts/build.mjs", "--check"], cwd=root, check=True)
version = json.loads((root / "package.json").read_text(encoding="utf-8"))["version"]
out = Path(sys.argv[1]).resolve()
out.mkdir(parents=True, exist_ok=False)
html = out / "PickRelease.html"
addon = out / "PickRelease-Extension.zip"
source = out / "PickRelease-Source.zip"
html.write_bytes(git("show", "HEAD:PickRelease.html"))
git("archive", "--format=zip", "--prefix=PickRelease-" + version + "/", "--output=" + str(source), "HEAD")
with ZipFile(addon, "x", ZIP_DEFLATED) as z:
    for name in ("index.html", "style.css", "main.js", "icon.png", "worker.js", "manifest.json", "LICENSE"):
        z.writestr("PickRelease/" + name, git("show", "HEAD:extension/" + name))
    z.writestr("安装说明.txt", git("show", "HEAD:docs/扩展安装.md"))
for name in (source, addon):
    with ZipFile(name) as z:
        assert z.testzip() is None
with (out / "SHA256SUMS.txt").open("x", encoding="ascii", newline="\n") as f:
    for path in (html, addon, source):
        f.write(hashlib.sha256(path.read_bytes()).hexdigest() + "  " + path.name + "\n")
        print(path.name, path.stat().st_size, "bytes")
