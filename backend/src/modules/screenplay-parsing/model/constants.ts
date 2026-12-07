/** Below either, a text layer is missing or unreadable and the script needs OCR. */
export const MIN_CHARS_PER_PAGE = 200;
export const MIN_WORDLIKE_RATIO = 0.75;

/** Action is the leftmost column that holds at least this share of lines. */
export const MIN_ACTION_LINE_SHARE = 0.08;

/** Line height is the smallest line-to-line gap that holds at least this share of gaps. */
export const MIN_LINE_GAP_SHARE = 0.1;

/** One Courier 12pt character. Real positions jitter far less, so a column wider than this is a different column. */
export const COLUMN_TOLERANCE_PT = 7.2;

export const MIN_CHARACTER_OFFSET_PT = 36;

export const SAME_LINE_TOLERANCE_PT = 2;

/** In line heights. */
export const BLANK_LINE_GAP = 1.5;

export const WORD_GAP_FONT_SHARE = 0.25;

/** The share of page height, top and bottom, where a page number can live. Same band liquid-os uses. */
export const PAGE_NUMBER_BAND = 0.12;

/**
 * A scene number as shooting scripts print it, letters before or after: `32`, `32A`, `A32`, `AA32`.
 * Letters mark scenes added between two numbered ones, and writers put them on either side.
 */
export const SCENE_NO = '[A-Z]{0,2}\\d+[A-Z]{0,2}';
const LOCATION_TYPE = 'INT\\.?\\s*\\/\\s*EXT|EXT\\.?\\s*\\/\\s*INT|I\\/E|INT|EXT|INTERIOR|EXTERIOR';

export const SCENE_HEADING = new RegExp(`^(?:${SCENE_NO}\\s+)?(?:${LOCATION_TYPE})\\b`);
/** What can close a scene heading: a time of day, or a word tying the scene to the one before. */
export const TIME_WORDS = 'DAY|NIGHT|MORNING|AFTERNOON|EVENING|DAWN|DUSK|SUNSET|SUNRISE|LATER|CONTINUOUS|SAME|MOMENTS LATER';
export const SCENE_HEADING_PARTS = new RegExp(`^(?:(${SCENE_NO})\\s+)?(${LOCATION_TYPE})\\.?\\s*(.*?)(?:\\s+${SCENE_NO})?(?:\\s+\\*)?$`);
export const TRANSITION = /^(?:[A-Z][A-Z .]*TO:|FADE (?:IN|OUT)[.:]?|FADE TO BLACK\.?|CUT TO BLACK\.?|THE END\.?)$/;
export const PAGE_NUMBER = /^\d{1,3}[A-Z]?\.?$/;
export const CONTINUED = new RegExp(`^(?:${SCENE_NO}\\s+)?\\(?CONTINUED\\)?(?::\\s*(?:\\(\\d+\\))?)?(?:\\s+${SCENE_NO})?(?:\\s+\\*)?$`);
/** A scene cut after numbering: its number stays, so the scenes after it keep theirs. `G32 OMITTED G32`. */
export const OMITTED = new RegExp(`^(?:${SCENE_NO}\\s+)?OMITTED\\b`);
export const CHARACTER_NAME = /^[A-Z][A-Z0-9 .'’\-&#/]{0,29}$/;
export const TRAILING_EXTENSION = /\s*\([^)]*\)\s*$/;

/** First match wins, so "word" comes last: other tools' producer strings can contain it. */
export const TOOLS: [tool: string, needle: string][] = [
  ['final_draft', 'final draft'],
  ['movie_magic', 'movie magic'],
  ['celtx', 'celtx'],
  ['fade_in', 'fade in'],
  ['writerduet', 'writerduet'],
  ['highland', 'highland'],
  ['scan', 'image conversion'],
  ['scan', 'paper capture'],
  ['word', 'word'],
];
