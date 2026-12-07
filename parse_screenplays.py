#!/usr/bin/env python3
"""Parse screenplays into ordered, typed segments for pre-chunking ingestion."""

import json
import re
from collections import Counter
from pathlib import Path

from screenpy import ScreenplayParser
from screenpy.parser.grammar import is_shot_type

RAW_DIR = Path("raw_txt")
OUT_DIR = Path("out")

# Numbered shooting drafts prefix (and repeat, right-margin) each slugline
# with its scene number, e.g. "1B   INT. KITCHEN - DAY   1B".
LEADING_SCENE_NUM = re.compile(r"^\d+[A-Z]?\s+")
TRAILING_SCENE_NUM = re.compile(r"\s+\d+[A-Z]?$")


class StrictScreenplayParser(ScreenplayParser):
    """
    Upstream ScreenPy accepts any all-caps line as a shot heading fallback
    (subject = leftover text), which pre-empts dialogue detection since
    headings are checked first. This tightens the gate to require an actual
    location type, a recognized shot-type keyword, or an ANGLE cue.
    """

    def _parse_shot_heading(self, line, line_num):
        stripped = line.strip()
        if not stripped:
            return None
        stripped = LEADING_SCENE_NUM.sub("", stripped)
        stripped = TRAILING_SCENE_NUM.sub("", stripped).strip()
        if not stripped or not stripped.isupper():
            return None
        has_location = stripped.startswith(("INT.", "EXT.", "INT ", "EXT ", "I/E"))
        has_shot_cue = is_shot_type(stripped) or stripped.startswith("ANGLE")
        if not (has_location or has_shot_cue):
            return None
        return self.shot_parser.parse(stripped, line_num)


def segment_to_dict(segment):
    record = {
        "id": segment.id,
        "type": segment.type.value,
        "content": segment.content,
        "parent_segment_id": segment.parent_segment_id,
        "child_segment_ids": segment.child_segment_ids,
    }
    if segment.heading:
        record["heading"] = segment.heading.model_dump(mode="json")
    if segment.dialogue:
        record["dialogue"] = segment.dialogue.model_dump(mode="json")
    if segment.transition:
        record["transition"] = segment.transition.model_dump(mode="json")
    if segment.capitalized_words:
        record["capitalized_words"] = segment.capitalized_words
    return record


def aggregate_locations(segments):
    """World locations, straight from shot heading grammar (INT./EXT. LOCATION)."""
    counts = Counter()
    for s in segments:
        heading = s.get("heading")
        if heading and heading.get("locations"):
            counts[" - ".join(heading["locations"])] += 1
    return dict(counts.most_common())


# Function words and shooting-script margin artifacts that ride along with
# the ALL-CAPS extraction regex but were never anyone's idea of a prop.
MENTION_STOPWORDS = {
    "THE", "OF", "IN", "OR", "AND", "NO", "ANY", "TO", "ON", "AT", "BY", "AS",
    "IS", "IT", "BE", "IF", "SO", "UP", "WE", "HE", "MY", "ME", "US", "DO",
    "GO", "AN", "ARE", "WAS", "HIS", "HER", "HIM", "ITS", "OUR", "YOU", "ALL",
    "BUT", "NOT", "CAN", "HAS", "HAD", "WHO", "NOW", "OUT", "OFF", "TOO",
    "VERY", "THAT", "THIS", "THEN", "THAN", "WITH", "FROM", "INTO", "ONTO",
    "OVER", "AWAY", "BACK", "JUST", "ONE", "TWO", "THREE",
    "OMITTED", "CONTINUED", "CONT'D", "CONT", "MORE", "END",
    "FADE", "CUT", "DISSOLVE",
    "DAY", "NIGHT", "MORNING", "EVENING", "AFTERNOON", "DAWN", "DUSK",
    "CONTINUOUS", "LATER", "SAME", "MOMENTS",
}


def aggregate_mentions(segments, characters):
    """
    Capitalized nouns in action lines: the same convention screenwriters use
    to flag props, SFX, and notable objects for a production's props/SFX
    breakdown. Heuristic, not verified entity typing — character names
    (already tracked separately via dialogue) and common function words /
    shooting-script artifacts are excluded.
    """
    known_characters = {name.upper() for name in characters}
    counts = Counter()
    for s in segments:
        for word in s.get("capitalized_words", []):
            upper = word.upper()
            if upper not in known_characters and upper not in MENTION_STOPWORDS:
                counts[word] += 1
    return dict(counts.most_common())


def main():
    OUT_DIR.mkdir(exist_ok=True)
    parser = StrictScreenplayParser()

    for txt_file in sorted(RAW_DIR.glob("*.txt")):
        screenplay = parser.parse_file(str(txt_file))
        segments = [segment_to_dict(s) for s in screenplay.segments]

        locations = aggregate_locations(segments)
        mentions = aggregate_mentions(segments, screenplay.characters)

        out_path = OUT_DIR / f"{txt_file.stem}.json"
        with open(out_path, "w") as f:
            json.dump(
                {
                    "title": screenplay.title,
                    "source_file": txt_file.name,
                    "segment_count": len(segments),
                    "characters": screenplay.characters,
                    "locations": locations,
                    "capitalized_mentions": mentions,
                    "segments": segments,
                },
                f,
                indent=2,
            )

        counts = {}
        for s in segments:
            counts[s["type"]] = counts.get(s["type"], 0) + 1
        print(f"{txt_file.name}: {len(segments)} segments -> {out_path}")
        print(f"  by type: {counts}")
        print(f"  characters: {len(screenplay.characters)}, locations: {len(locations)}, capitalized mentions: {len(mentions)}")


if __name__ == "__main__":
    main()
