"""List 'X, above' / 'X (above)' / 'see X below' pointers whose named heading is not in that direction in the same file."""
import pathlib, re
NEW = pathlib.Path(__file__).parent / "NEW"
n_all = n_bad = 0
for p in sorted(NEW.rglob("*.md")):
    if p.name in ("MAPPING.md", "00-INDEX.md"): continue
    L = p.read_text().split("\n")
    heads = [(i, re.sub(r"[^a-z0-9 ]", "", l.lstrip("#").lower()).strip()) for i, l in enumerate(L) if re.match(r"^#{2,4} ", l)]
    for i, l in enumerate(L):
        for m in re.finditer(r"([A-Z][A-Za-z0-9 &'/-]{3,60}?),? \(?(above|below)\b", l):
            name = re.sub(r"[^a-z0-9 ]", "", m.group(1).lower()).strip(); d = m.group(2); n_all += 1
            words = [w for w in name.split() if len(w) > 3][:3]
            if not words: continue
            hits = [j for j, h in heads if all(w in h for w in words)]
            ok = any((j < i) if d == "above" else (j > i) for j in hits)
            if not ok:
                n_bad += 1
                where = "elsewhere in file" if hits else "no such heading in file"
                print(f"{p.relative_to(NEW)}:{i+1}: '{m.group(0)}' ({where})")
print("pointers:", n_all, " suspicious:", n_bad)
