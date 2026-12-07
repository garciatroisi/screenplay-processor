#!/usr/bin/env python3
"""Measure how consistently a folder of screenplay PDFs follows the standard format."""

import csv
import json
import re
import statistics
import subprocess
import sys
from collections import Counter
from dataclasses import dataclass
from pathlib import Path

TXT_DIR = Path("format_txt")
OUT_DIR = Path("metrics")

MIN_CHARS_PER_PAGE = 200
MIN_WORDLIKE_RATIO = 0.75
MIN_ACTION_LINE_SHARE = 0.08
MIN_CUE_OFFSET = 5
COLUMN_TOLERANCE = 2
RIGHT_ALIGNED_MIN_INDENT = 40
PAGE_EDGE_LINES = 3
MIN_CUES_FOR_INTRO = 3
RULE_HOLDS_RATIO = 0.95
MIN_GROUP_SIZE = 5

HEADING = re.compile(r"^(?:\d+[A-Z]?\s+)?(?:INT\.?\s*/\s*EXT|EXT\.?\s*/\s*INT|I/E|INT|EXT|INTERIOR|EXTERIOR)\b")
HEADING_PERIOD = re.compile(r"\b(?:INT|EXT|I/E)\.")
SCENE_NUMBER = re.compile(r"^\d+[A-Z]?\s+")
TIME_OF_DAY = re.compile(
    r"[-–—]+\s*(?:DAY|NIGHT|MORNING|AFTERNOON|EVENING|DAWN|DUSK|SUNSET|SUNRISE|LATER|CONTINUOUS|SAME|MOMENTS LATER)\b",
    re.I,
)
TRANSITION = re.compile(r"^(?:[A-Z][A-Z .]*TO:|FADE (?:IN|OUT)[.:]?|FADE TO BLACK\.?|CUT TO BLACK\.?|THE END\.?)$")
ENDING = re.compile(r"^(?:FADE OUT|FADE TO BLACK|CUT TO BLACK|THE END)")
PAGE_NUMBER = re.compile(r"^\d{1,3}[A-Z]?\.?$")
CONTINUED = re.compile(r"^\(?CONTINUED\)?(?::\s*(?:\(\d+\))?)?$")
CUE_NAME = re.compile(r"^[A-Z][A-Z0-9 .'’\-&#/]{0,29}$")
TRAILING_EXTENSION = re.compile(r"\s*\([^)]*\)\s*$")
ACT_MARKER = re.compile(r"^(?:COLD OPEN|TEASER|ACT (?:ONE|TWO|THREE|FOUR|FIVE|SIX|[IVX]+|\d+))\b")
EXTENSIONS = {
    "uses_vo": re.compile(r"\(V\.?\s?O\.?\)", re.I),
    "uses_os": re.compile(r"\(O\.?\s?S\.?\)", re.I),
    "uses_oc": re.compile(r"\(O\.?\s?C\.?\)", re.I),
    "uses_contd": re.compile(r"\((?:CONT[’']?D\.?|CONT\.?|CONTINUING)\)", re.I),
}
TOOLS = [
    ("final_draft", "final draft"),
    ("movie_magic", "movie magic"),
    ("celtx", "celtx"),
    ("fade_in", "fade in"),
    ("writerduet", "writerduet"),
    ("highland", "highland"),
    ("scan", "image conversion"),
    ("scan", "paper capture"),
    ("word", "word"),
]
IDENTITY_FIELDS = ("file", "kind", "tool", "pdf_year", "text_quality", "needs_ocr")
RATIO_FIELDS = {
    "heading_caps", "heading_int_period", "heading_time_of_day", "heading_scene_numbers",
    "heading_at_action_col", "cue_consistency", "dialogue_consistency", "grid_coverage",
    "transitions_right_aligned", "page_numbers", "page_number_top", "page_number_period", "intro_caps",
}


@dataclass
class Columns:
    action: int
    cue: int | None
    dialogue: int | None
    parenthetical: int | None


def main():
    pdf_dir = Path(sys.argv[1])
    TXT_DIR.mkdir(exist_ok=True)
    OUT_DIR.mkdir(exist_ok=True)

    rows = [measure_pdf(p) for p in sorted(pdf_dir.iterdir()) if p.suffix.lower() == ".pdf"]
    write_csv(rows, OUT_DIR / "per_script.csv")
    summary = summarize(rows)
    (OUT_DIR / "summary.json").write_text(json.dumps(summary, indent=2))
    print_summary(summary)


def measure_pdf(path):
    info = read_pdf_info(path)
    text = extract_text(path)
    chars_per_page, wordlike = text_quality(text, info["pages"])
    row = {
        "file": path.stem,
        "kind": "tv_pilot" if "pilot" in path.stem.lower() else "film",
        "tool": info["tool"],
        "pdf_year": info["year"],
        "text_quality": round(wordlike, 2),
        "needs_ocr": chars_per_page < MIN_CHARS_PER_PAGE or wordlike < MIN_WORDLIKE_RATIO,
        "pages": info["pages"],
    }
    if not row["needs_ocr"]:
        row.update(measure_text(text))
    return row


def read_pdf_info(path):
    out = subprocess.run(["pdfinfo", str(path)], capture_output=True, text=True, errors="ignore").stdout
    fields = dict(line.split(":", 1) for line in out.splitlines() if ":" in line)
    source = f"{fields.get('Creator', '')} {fields.get('Producer', '')}".lower()
    year = re.search(r"\b(19|20)\d\d\b", fields.get("CreationDate", ""))
    return {
        "pages": int(fields.get("Pages", "0").strip()),
        "tool": next((tool for tool, needle in TOOLS if needle in source), "other" if source.strip() else "unknown"),
        "year": int(year.group()) if year else None,
    }


def extract_text(path):
    cached = TXT_DIR / f"{path.stem}.txt"
    if not cached.exists():
        out = subprocess.run(["pdftotext", "-layout", str(path), "-"], capture_output=True).stdout
        cached.write_bytes(out)
    return cached.read_text(errors="ignore")


def text_quality(text, pages):
    """A text layer can exist and still be unreadable (broken font encodings), so both size and words count."""
    tokens = text.split()
    wordlike = sum(1 for t in tokens if is_wordlike(t))
    return len(text.strip()) / max(pages, 1), wordlike / len(tokens) if tokens else 0.0


def is_wordlike(token):
    core = token.strip("\"'()[]{}.,!?;:-–—*“”‘’")
    return core.isdigit() or (core.replace("'", "").replace("’", "").replace("-", "").isalpha() and bool(re.search(r"[aeiouyAEIOUY]", core)))


def measure_text(text):
    page_lines = [[line.rstrip() for line in page.split("\n")] for page in text.split("\f") if page.strip()]
    lines = [line for page in page_lines for line in page]
    columns, cue_consistency, dialogue_consistency = learn_columns(lines)
    tagged_pages = classify(page_lines, columns)
    tagged = [pair for page in tagged_pages for pair in page]
    by_kind = {}
    for line, kind in tagged:
        by_kind.setdefault(kind, []).append(line)

    headings = by_kind.get("heading", [])
    cues = by_kind.get("cue", [])
    transitions = [t for t in by_kind.get("transition", []) if not t.strip().startswith("FADE IN")]
    content = [kind for _, kind in tagged if kind not in ("blank", "page_number")]
    numbered_pages = [page_number_position(page) for page in tagged_pages[1:]]
    found_numbers = [n for n in numbered_pages if n is not None]
    grid_found = columns.cue is not None and columns.dialogue is not None

    return {
        "title_page": is_title_page(tagged_pages[0]),
        "starts_fade_in": any(line.strip().startswith("FADE IN") for page in page_lines[:2] for line in page),
        "ends_fade_out": any(ENDING.match(line.strip()) for page in page_lines[-2:] for line in page),
        "act_markers": any(ACT_MARKER.match(line.strip()) for line in lines),
        "headings": len(headings),
        "heading_caps": ratio(headings, lambda h: h.strip() == h.strip().upper()),
        "heading_int_period": ratio(headings, lambda h: bool(HEADING_PERIOD.search(h))),
        "heading_time_of_day": ratio(headings, lambda h: bool(TIME_OF_DAY.search(h))),
        "heading_scene_numbers": ratio(headings, lambda h: bool(SCENE_NUMBER.match(h.strip()))),
        "heading_at_action_col": ratio(headings, lambda h: near(heading_text_start(h), columns.action)),
        "grid_found": grid_found,
        "grid_order": grid_found and columns.cue > columns.dialogue > columns.action,
        "paren_between": None if not grid_found or columns.parenthetical is None
        else columns.cue > columns.parenthetical > columns.dialogue,
        "cue_offset": offset(columns.cue, columns.action),
        "parenthetical_offset": offset(columns.parenthetical, columns.action),
        "dialogue_offset": offset(columns.dialogue, columns.action),
        "cue_consistency": cue_consistency,
        "dialogue_consistency": dialogue_consistency,
        "grid_coverage": round(1 - content.count("other") / len(content), 3) if content else None,
        "dialogue_width_p90": width_p90(by_kind.get("dialogue", [])),
        "action_width_p90": width_p90(by_kind.get("action", [])),
        **{name: any(rx.search(c) for c in cues) for name, rx in EXTENSIONS.items()},
        "uses_more": "more" in by_kind,
        "uses_continued": "continued" in by_kind,
        "transitions": len(transitions),
        "transitions_right_aligned": ratio(transitions, lambda t: indent(t) >= RIGHT_ALIGNED_MIN_INDENT),
        "page_numbers": round(len(found_numbers) / len(numbered_pages), 3) if numbered_pages else None,
        "page_number_top": ratio(found_numbers, lambda n: n[0] == "top"),
        "page_number_period": ratio(found_numbers, lambda n: n[1].endswith(".")),
        "lines_per_page": statistics.median(sum(1 for l in p if l.strip()) for p in page_lines[1:]) if len(page_lines) > 1 else None,
        "intro_caps": intro_caps(tagged),
    }


def learn_columns(lines):
    """
    Columns are learned per script because only their order is standard: the cue sits
    anywhere from 19 to 34 columns right of action depending on tool and era.
    """
    indents = Counter(indent(l) for l in lines if l.strip())
    total = sum(indents.values())
    action = min((i for i, n in indents.items() if n >= MIN_ACTION_LINE_SHARE * total), default=min(indents))
    cues, dialogue, parentheticals = [], [], []

    for line, following in zip(lines, lines[1:]):
        s = line.strip()
        if not s or not following.strip() or HEADING.match(s) or TRANSITION.match(s) or not is_cue_text(s):
            continue
        cue_indent, next_indent = indent(line), indent(following)
        if cue_indent < action + MIN_CUE_OFFSET or not action < next_indent < cue_indent:
            continue
        cues.append(cue_indent)
        (parentheticals if following.strip().startswith("(") else dialogue).append(next_indent)

    columns = Columns(action, mode(cues), mode(dialogue), mode(parentheticals))
    return columns, share_near(cues, columns.cue), share_near(dialogue, columns.dialogue)


def classify(page_lines, columns):
    tagged_pages = []
    for page in page_lines:
        nonblank = [i for i, l in enumerate(page) if l.strip()]
        edges = set(nonblank[:PAGE_EDGE_LINES] + nonblank[-PAGE_EDGE_LINES:])
        in_dialogue = paren_open = False
        tagged = []
        for i, line in enumerate(page):
            kind = line_kind(line, i in edges, columns, in_dialogue, paren_open)
            in_dialogue = kind in ("cue", "parenthetical", "dialogue")
            paren_open = kind == "parenthetical" and ")" not in line
            tagged.append((line, kind))
        tagged_pages.append(tagged)
    return tagged_pages


def line_kind(line, at_page_edge, columns, in_dialogue, paren_open):
    s = line.strip()
    if not s:
        return "blank"
    if at_page_edge and PAGE_NUMBER.match(s):
        return "page_number"
    if s == "(MORE)":
        return "more"
    if CONTINUED.match(s):
        return "continued"
    if HEADING.match(s):
        return "heading"
    if TRANSITION.match(s):
        return "transition"
    if in_dialogue and (paren_open or s.startswith("(")):
        return "parenthetical"
    if near(indent(line), columns.cue) and is_cue_text(s):
        return "cue"
    if in_dialogue and near(indent(line), columns.dialogue):
        return "dialogue"
    if near(indent(line), columns.action):
        return "action"
    return "other"


def is_cue_text(s):
    name = cue_name(s)
    return bool(CUE_NAME.match(name)) and not s.endswith(":")


def cue_name(s):
    previous = None
    while previous != s:
        previous, s = s, TRAILING_EXTENSION.sub("", s)
    return s.strip()


def is_title_page(tagged):
    kinds = [k for _, k in tagged if k != "blank"]
    return 0 < len(kinds) <= 30 and not {"heading", "cue", "dialogue"} & set(kinds)


def page_number_position(tagged):
    nonblank = [(i, line) for i, (line, kind) in enumerate(tagged) if kind != "blank"]
    for i, line in nonblank:
        if tagged[i][1] == "page_number":
            return ("top" if i < len(tagged) / 2 else "bottom", line.strip())
    return None


def intro_caps(tagged):
    """Share of recurring speakers whose name shows up in caps in action before they first speak."""
    action_text, action_ends, first_cue, cue_counts = [], [], {}, Counter()
    length = 0
    for line, kind in tagged:
        if kind == "action":
            action_text.append(line)
            length += len(line) + 1
        elif kind == "cue":
            name = cue_name(line.strip())
            cue_counts[name] += 1
            first_cue.setdefault(name, length)
    joined = "\n".join(action_text)
    names = [n for n, c in cue_counts.items() if c >= MIN_CUES_FOR_INTRO]
    if not names:
        return None
    introduced = sum(
        1 for n in names if re.compile(rf"(?<![A-Z]){re.escape(n)}(?![A-Z])").search(joined, 0, first_cue[n])
    )
    return round(introduced / len(names), 3)


def heading_text_start(line):
    s = line.strip()
    return indent(line) + len(s) - len(SCENE_NUMBER.sub("", s, count=1))


def indent(line):
    return len(line) - len(line.lstrip(" "))


def near(value, column):
    return column is not None and abs(value - column) <= COLUMN_TOLERANCE


def mode(values):
    return Counter(values).most_common(1)[0][0] if values else None


def share_near(values, column):
    return round(sum(1 for v in values if near(v, column)) / len(values), 3) if values else None


def offset(column, action):
    return None if column is None else column - action


def ratio(items, predicate):
    return round(sum(1 for i in items if predicate(i)) / len(items), 3) if items else None


def width_p90(lines):
    widths = [len(l.strip()) for l in lines]
    return statistics.quantiles(widths, n=10)[-1] if len(widths) >= 2 else None


def write_csv(rows, path):
    fields = list(max(rows, key=len).keys())
    with open(path, "w", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=fields, restval="")
        writer.writeheader()
        writer.writerows(rows)


def summarize(rows):
    groups = {"all": rows}
    for field in ("kind", "tool"):
        for value in sorted({r[field] for r in rows}):
            groups[f"{field}:{value}"] = [r for r in rows if r[field] == value]
    return {name: summarize_group(g) for name, g in groups.items() if len(g) >= MIN_GROUP_SIZE}


def summarize_group(rows):
    measured = [r for r in rows if not r["needs_ocr"]]
    summary = {"scripts": len(rows), "needs_ocr": len(rows) - len(measured), "measured": len(measured)}
    keys = [k for k in max(rows, key=len) if k not in IDENTITY_FIELDS]

    for key in keys:
        values = [r[key] for r in measured if r.get(key) is not None]
        if not values:
            continue
        if all(isinstance(v, bool) for v in values):
            summary[key] = {"n": len(values), "pct_true": round(100 * sum(values) / len(values), 1)}
            continue
        deciles = statistics.quantiles(values, n=10) if len(values) >= 2 else [values[0]] * 9
        stats = {"n": len(values), "median": statistics.median(values), "p10": deciles[0], "p90": deciles[-1]}
        if key in RATIO_FIELDS:
            stats["pct_holds"] = round(100 * sum(1 for v in values if v >= RULE_HOLDS_RATIO) / len(values), 1)
        else:
            stats["top"] = Counter(values).most_common(3)
        summary[key] = stats
    return summary


def print_summary(summary):
    groups = list(summary)
    print("group".ljust(28) + "".join(g.ljust(18) for g in groups))
    for label in ("scripts", "needs_ocr", "measured"):
        print(label.ljust(28) + "".join(str(summary[g][label]).ljust(18) for g in groups))
    for key, stats in summary["all"].items():
        if not isinstance(stats, dict):
            continue
        cells = [format_cell(summary[g].get(key)) for g in groups]
        print(key.ljust(28) + "".join(c.ljust(18) for c in cells))


def format_cell(stats):
    if stats is None:
        return "-"
    if "pct_true" in stats:
        return f"{stats['pct_true']}% n={stats['n']}"
    if "pct_holds" in stats:
        return f"{stats['pct_holds']}%≥.95 m={stats['median']}"
    return f"med={stats['median']}"


if __name__ == "__main__":
    main()
