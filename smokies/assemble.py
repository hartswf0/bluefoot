"""Reassemble Blue Foot archives from a Git checkout with integrity checks."""
import hashlib
import json
from pathlib import Path
from tempfile import NamedTemporaryFile

root = Path(__file__).resolve().parent
for item in json.loads((root / "packages.json").read_text()).values():
    target = root / item["name"]
    if target.exists():
        print("Already present", target.name)
        continue
    check = hashlib.sha256()
    with NamedTemporaryFile(dir=root, delete=False) as out:
        path = Path(out.name)
        for name in item["parts"]:
            data = (root / name).read_bytes()
            check.update(data)
            out.write(data)
    if path.stat().st_size != item["bytes"] or check.hexdigest() != item["sha256"]:
        path.unlink()
        raise ValueError("Archive failed verification " + target.name)
    path.rename(target)
    print("Verified", target.name)
