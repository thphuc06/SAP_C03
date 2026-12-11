"""Build data/index.json from data/modules/*.json and data/exams/*.json.

Run from the site folder after editing any content file:
    python tools/build_data.py
"""
import json
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
MOD_DIR = ROOT / "data" / "modules"
EX_DIR = ROOT / "data" / "exams"
ICON_DIR = ROOT / "assets" / "aws"

icons = {p.stem for p in ICON_DIR.glob("*.svg")}
problems = []


def clean_icons(keys, where):
    out = []
    for k in keys or []:
        if k in icons:
            out.append(k)
        else:
            problems.append(f"{where}: unknown icon {k}")
    return out


def plain(s):
    return re.sub(r"[*=`]", "", s or "")


modules, cards, quiz, search = [], [], [], []
for f in sorted(MOD_DIR.glob("*.json")):
    m = json.loads(f.read_text(encoding="utf-8"))
    mid = m["id"]
    m["services"] = clean_icons(m.get("services"), mid)
    for st in (m.get("flow") or {}).get("steps", []):
        if st.get("icon") and st["icon"] not in icons:
            problems.append(f"{mid}: unknown flow icon {st['icon']}")
            st.pop("icon")
    for si, sec in enumerate(m.get("sections", [])):
        dg = sec.get("diagram")
        if not dg:
            continue
        if not dg.get("nodes"):
            problems.append(f"{mid}: section {si} diagram has no nodes"); sec.pop("diagram"); continue
        for nd in dg["nodes"]:
            if nd.get("icon") and nd["icon"] not in icons:
                problems.append(f"{mid}: unknown diagram icon {nd['icon']}")
                nd.pop("icon")
    for i, q in enumerate(m.get("quiz", [])):
        if not q.get("answer") or max(q["answer"]) >= len(q["options"]):
            problems.append(f"{mid}: quiz {i} bad answer index")
    f.write_text(json.dumps(m, ensure_ascii=False, indent=1), encoding="utf-8")
    modules.append({
        "id": mid, "domain": m["domain"], "task": m.get("task"),
        "title": m["title"], "titleVi": m.get("titleVi", ""), "core": m.get("core", ""),
        "services": m["services"],
        "n": {"s": len(m.get("sections", [])), "f": len(m.get("flashcards", [])), "q": len(m.get("quiz", []))},
    })
    for i, c in enumerate(m.get("flashcards", [])):
        cards.append({"id": f"{mid}-{i}", "m": mid, "d": m["domain"], "q": c["q"], "a": c["a"]})
    for i, q in enumerate(m.get("quiz", [])):
        quiz.append({"id": f"{mid}-q{i}", "module": mid, "domain": m["domain"], **q})
    for i, s in enumerate(m.get("sections", [])):
        text = " ".join([plain(s.get("body")), " ".join(s.get("points", []))])[:400]
        search.append({"m": mid, "s": i, "h": s.get("heading", ""), "t": plain(text)})

exams = []
for f in sorted(EX_DIR.glob("*.json")):
    e = json.loads(f.read_text(encoding="utf-8"))
    for i, q in enumerate(e.get("questions", [])):
        if not q.get("answer") or max(q["answer"]) >= len(q["options"]):
            problems.append(f"{f.name}: question {i+1} bad answer index")
    exams.append({"id": e["id"], "title": e["title"], "n": len(e.get("questions", []))})

out = {"modules": modules, "cards": cards, "quiz": quiz, "search": search, "exams": exams}
(ROOT / "data" / "index.json").write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
print(f"{len(modules)} modules, {len(cards)} cards, {len(quiz)} quiz, {len(exams)} exams")
for p in problems:
    print("WARN", p)
sys.exit(0)
