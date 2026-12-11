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
        arcs = sec.get("arch")
        arcs = [] if not arcs else (arcs if isinstance(arcs, list) else [arcs])
        for ai, a in enumerate(arcs):
            where = f"{mid}: section {si} arch {ai}"
            for key in ("w", "h", "nodes"):
                if not a.get(key):
                    problems.append(f"{where}: missing {key}")
            ids = set()
            for nd in a.get("nodes", []):
                ids.add(nd.get("id"))
                if nd.get("icon") and nd["icon"] not in icons:
                    problems.append(f"{where}: unknown icon {nd['icon']}"); nd.pop("icon")
                if not (0 <= nd.get("x", -1) < a.get("w", 0) and 0 <= nd.get("y", -1) < a.get("h", 0)):
                    problems.append(f"{where}: node {nd.get('id')} outside grid")
            for g in a.get("groups", []):
                if g.get("x", 0) < 0 or g.get("y", 0) < 0 or g.get("x", 0) + g.get("w", 0) > a.get("w", 0) or g.get("y", 0) + g.get("h", 0) > a.get("h", 0):
                    problems.append(f"{where}: group {g.get('label')} outside grid")
            eids = set()
            for e in a.get("edges", []):
                eids.add(e.get("id") or f"{e.get('from')}-{e.get('to')}")
                if e.get("from") not in ids or e.get("to") not in ids:
                    problems.append(f"{where}: edge {e.get('from')}->{e.get('to')} has unknown node")
            for st in a.get("steps", []):
                for x in st.get("nodes", []):
                    if x not in ids: problems.append(f"{where}: step '{st.get('title')}' unknown node {x}")
                for x in st.get("edges", []):
                    if x not in eids: problems.append(f"{where}: step '{st.get('title')}' unknown edge {x}")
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
