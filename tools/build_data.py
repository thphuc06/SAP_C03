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
OLD_IDS = {f"{i:02}" for i in range(1, 79)}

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


chapters = json.loads((ROOT / "data" / "chapters.json").read_text(encoding="utf-8"))
chapter_ids = {chapter["id"] for chapter in chapters}
if len(chapter_ids) != len(chapters):
    problems.append("chapters: duplicate id")
for chapter in chapters:
    clean_icons([chapter["icon"]], f"chapter {chapter['id']}")
chapters.sort(key=lambda chapter: chapter["id"])

modules, cards, quiz, search = [], [], [], []
sources = {}
for f in sorted(MOD_DIR.glob("*.json")):
    m = json.loads(f.read_text(encoding="utf-8"))
    mid = m["id"]
    chapter = m.get("chapter")
    if chapter not in chapter_ids:
        problems.append(f"{mid}: unknown chapter {chapter}")
    if not re.fullmatch(r"[0-9]{4}", mid) or f.stem != mid:
        problems.append(f"{f.name}: expected a lesson id in CCLL format matching the file name")
    elif chapter != int(mid[:2]) or int(mid[2:]) == 0 or m.get("num") != f"{int(mid[:2])}.{int(mid[2:])}":
        problems.append(f"{mid}: chapter and lesson number must match the id")
    if type(m.get("c03")) is not bool:
        problems.append(f"{mid}: c03 must be a boolean")
    if not m.get("from"):
        problems.append(f"{mid}: missing source ids")
    for source in m.get("from", []):
        if source in sources:
            problems.append(f"{mid}: source {source} already appears in {sources[source]}")
        sources[source] = mid
    m["services"] = clean_icons(m.get("services"), mid)
    for st in (m.get("flow") or {}).get("steps", []):
        if st.get("icon") and st["icon"] not in icons:
            problems.append(f"{mid}: unknown flow icon {st['icon']}")
            st.pop("icon")
    for si, sec in enumerate(m.get("sections", [])):
        clean_icons(sec.get("services"), f"{mid}: section {si}")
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
        for step in sec.get("steps", []):
            if step.get("icon"):
                clean_icons([step["icon"]], f"{mid}: section {si} step")
        diagrams = ([sec["diagram"]] if sec.get("diagram") else []) + sec.get("diagrams", [])
        for diagram in diagrams:
            if not diagram.get("nodes"):
                problems.append(f"{mid}: section {si} diagram has no nodes")
            for node in diagram.get("nodes", []):
                if node.get("icon"):
                    clean_icons([node["icon"]], f"{mid}: section {si} diagram")
    for i, q in enumerate(m.get("quiz", [])):
        if not q.get("answer") or max(q["answer"]) >= len(q["options"]):
            problems.append(f"{mid}: quiz {i} bad answer index")
    modules.append({
        "id": mid, "chapter": chapter, "num": m.get("num"), "c03": m.get("c03"), "from": m.get("from", []),
        "domain": m["domain"], "task": m.get("task"),
        "title": m["title"], "titleVi": m.get("titleVi", ""), "core": m.get("core", ""),
        "services": m["services"],
        "n": {"s": len(m.get("sections", [])), "f": len(m.get("flashcards", [])), "q": len(m.get("quiz", []))},
    })
    for i, c in enumerate(m.get("flashcards", [])):
        cards.append({"id": f"{mid}-{i}", "m": mid, "d": m["domain"], "q": c["q"], "a": c["a"]})
    for i, q in enumerate(m.get("quiz", [])):
        quiz.append({"id": f"{mid}-q{i}", "module": mid, "domain": m["domain"], **q})
    for i, s in enumerate(m.get("sections", [])):
        parts = [s.get("body", ""), *s.get("points", []), *s.get("services", [])]
        parts.extend(f"{step['title']} {step['text']}" for step in s.get("steps", []))
        text = " ".join(parts)
        search.append({"m": mid, "s": i, "h": s.get("heading", ""), "t": plain(text)})

modules.sort(key=lambda lesson: lesson["id"])
module_ids = {lesson["id"] for lesson in modules}
if set(sources) != OLD_IDS:
    problems.append(f"sources: missing {sorted(OLD_IDS - sources.keys())}, unexpected {sorted(sources.keys() - OLD_IDS)}")

maps = json.loads((ROOT / "data" / "migrate.json").read_text(encoding="utf-8"))
if maps.get("modules") != sources:
    problems.append("migration: modules map must match the lesson sources")
for name, items, separator in (("cards", cards, "-"), ("quiz", quiz, "-q")):
    ids = {item["id"] for item in items}
    for source, target in maps.get(name, {}).items():
        old, marker, index = source.partition(separator)
        if not index.isdecimal() or marker != separator or old not in sources:
            problems.append(f"migration: invalid {name} key {source}")
        elif target not in ids or target.partition(separator)[0] != sources[old]:
            problems.append(f"migration: {name} {source} has invalid target {target}")

exams = []
for f in sorted(EX_DIR.glob("*.json")):
    e = json.loads(f.read_text(encoding="utf-8"))
    for i, q in enumerate(e.get("questions", [])):
        if not q.get("answer") or max(q["answer"]) >= len(q["options"]):
            problems.append(f"{f.name}: question {i+1} bad answer index")
        if q.get("module") not in module_ids:
            problems.append(f"{f.name}: question {i+1} references unknown lesson {q.get('module')}")
    exams.append({"id": e["id"], "title": e["title"], "n": len(e.get("questions", []))})

print(f"{len(modules)} modules, {len(cards)} cards, {len(quiz)} quiz, {len(exams)} exams")
for p in problems:
    print("WARN", p)
if problems:
    sys.exit(1)
out = {"chapters": chapters, "modules": modules, "cards": cards, "quiz": quiz, "search": search, "exams": exams}
(ROOT / "data" / "index.json").write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
# Icon names for the tutor's diagram tool.
(ROOT / "data" / "icons.json").write_text(json.dumps(sorted(icons), separators=(",", ":")), encoding="utf-8")
