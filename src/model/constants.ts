export const POINTS_PER_INCH = 72;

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

/** Transitions are pushed to the right margin, about 4.5" right of action in the Nicholl sample. */
export const RIGHT_ALIGNED_MIN_OFFSET_PT = 252;

export const SAME_LINE_TOLERANCE_PT = 2;

/** In line heights. */
export const BLANK_LINE_GAP = 1.5;

export const WORD_GAP_FONT_SHARE = 0.25;

/** The share of page height, top and bottom, where a page number can live. Same band liquid-os uses. */
export const PAGE_NUMBER_BAND = 0.12;

export const MIN_CHARACTER_LINES_FOR_INTRO = 3;
export const RULE_HOLDS_RATIO = 0.95;
export const MIN_GROUP_SIZE = 5;

/**
 * A scene number as shooting scripts print it, letters before or after: `32`, `32A`, `A32`, `AA32`.
 * Letters mark scenes added between two numbered ones, and writers put them on either side.
 */
const SCENE_NO = '[A-Z]{0,2}\\d+[A-Z]{0,2}';
const LOCATION_TYPE = 'INT\\.?\\s*\\/\\s*EXT|EXT\\.?\\s*\\/\\s*INT|I\\/E|INT|EXT|INTERIOR|EXTERIOR';

export const SCENE_HEADING = new RegExp(`^(?:${SCENE_NO}\\s+)?(?:${LOCATION_TYPE})\\b`);
export const SCENE_HEADING_PERIOD = /\b(?:INT|EXT|I\/E)\./;
export const SCENE_NUMBER = new RegExp(`^${SCENE_NO}\\s+`);
/** A scene number opening a line, alone in its run or followed by the heading. */
export const LEADING_SCENE_NUMBER = new RegExp(`^${SCENE_NO}(?:\\s+|$)`);
/** What can close a scene heading: a time of day, or a word tying the scene to the one before. */
export const TIME_WORDS = 'DAY|NIGHT|MORNING|AFTERNOON|EVENING|DAWN|DUSK|SUNSET|SUNRISE|LATER|CONTINUOUS|SAME|MOMENTS LATER';
export const TIME_OF_DAY = new RegExp(`[-–—]+\\s*(?:${TIME_WORDS})\\b`, 'i');
export const SCENE_HEADING_PARTS = new RegExp(`^(?:(${SCENE_NO})\\s+)?(${LOCATION_TYPE})\\.?\\s*(.*?)(?:\\s+${SCENE_NO})?(?:\\s+\\*)?$`);
export const TRANSITION = /^(?:[A-Z][A-Z .]*TO:|FADE (?:IN|OUT)[.:]?|FADE TO BLACK\.?|CUT TO BLACK\.?|THE END\.?)$/;
export const ENDING = /^(?:FADE OUT|FADE TO BLACK|CUT TO BLACK|THE END)/;
export const PAGE_NUMBER = /^\d{1,3}[A-Z]?\.?$/;
export const CONTINUED = new RegExp(`^(?:${SCENE_NO}\\s+)?\\(?CONTINUED\\)?(?::\\s*(?:\\(\\d+\\))?)?(?:\\s+${SCENE_NO})?(?:\\s+\\*)?$`);
/** A scene cut after numbering: its number stays, so the scenes after it keep theirs. `G32 OMITTED G32`. */
export const OMITTED = new RegExp(`^(?:${SCENE_NO}\\s+)?OMITTED\\b`);
export const CHARACTER_NAME = /^[A-Z][A-Z0-9 .'’\-&#/]{0,29}$/;
export const TRAILING_EXTENSION = /\s*\([^)]*\)\s*$/;
export const ACT_MARKER = /^(?:COLD OPEN|TEASER|ACT (?:ONE|TWO|THREE|FOUR|FIVE|SIX|[IVX]+|\d+))\b/;
/** Spellings vary in the corpus: missing periods, a space in `CONT' D`, zero for O in `V.0.` and `0.S.`. All count. */
export const EXTENSIONS: Record<string, RegExp> = {
  uses_vo: /\(V\.?\s?[O0]\.?\)/i,
  uses_os: /\([O0]\.?\s?S\.?\)/i,
  uses_oc: /\([O0]\.?\s?C\.?\)/i,
  uses_contd: /\((?:CONT[’']?\s?D\.?|CONT\.?|CONTINUING)\)/i,
  uses_phone: /\((?:INTO|ON|OVER) (?:THE )?PHONE\)|\(FILTERED\)/i,
  uses_prelap: /\(PRE-?LAP\)/i,
};

/** Tested on scene headings only. */
export const SCENE_HEADING_PATTERNS: Record<string, RegExp> = {
  uses_combined_int_ext: new RegExp(`^(?:${SCENE_NO}\\s+)?(?:INT\\.?\\s*\\/\\s*EXT|EXT\\.?\\s*\\/\\s*INT|I\\/E)`),
  uses_continuous: /[-–—]\s*CONTINUOUS\b/,
  uses_later: /[-–—]\s*(?:MOMENTS )?LATER\b/,
  uses_same: /[-–—]\s*SAME\b/,
};

/**
 * Tested on every line outside speech (character names, parentheticals, dialogue), so a word shouted in
 * dialogue, like PAN, doesn't count as a camera direction. Case-sensitive: these are written in caps.
 */
export const ELEMENT_PATTERNS: Record<string, RegExp> = {
  uses_pov: /\bPOV\b|\bP\.O\.V\./,
  uses_close: /\b(?:CLOSE ON|CLOSE UP|CLOSE-UP|CLOSEUP|EXTREME CLOSE|ECU)\b/,
  uses_angle: /\bANGLE\b/,
  uses_wide: /\b(?:WIDE SHOT|WIDE ON|ESTABLISHING)\b/,
  uses_insert: /^INSERT\b/,
  uses_camera: /\bCAMERA\b/,
  uses_camera_move: /\b(?:PANS?|DOLLY|TRACKING|TRACKS|ZOOMS?|CRANE)\b/,
  uses_freeze_slowmo: /\b(?:FREEZE FRAME|SLOW MOTION|SLO-MO)\b/,
  uses_montage: /\b(?:MONTAGE|SERIES OF SHOTS)\b/,
  uses_intercut: /\bINTER-?CUT\b/,
  uses_back_to: /\bBACK TO\b/,
  uses_flashback: /\bFLASH ?BACK\b/,
  uses_super: /\b(?:SUPER|SUPERIMPOSE|TITLE CARD|TITLE OVER|CHYRON)\b/,
  uses_black: /^(?:BLACK|OVER BLACK|BLACK SCREEN)[.:]?$/,
  uses_sfx: /\bSFX\b|\bSOUND OF\b/,
};

/** A revision mark is an asterisk alone at the right end of a line. */
export const REVISION_MARK = /\s\*$/;
/** A running header naming the draft, with a date or a number. Only looked for in the top band of a page. */
export const REVISION_HEADER = /\b(?:Revision|Revised|REVISED|Draft|DRAFT)\b.*\d/;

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

/** Columns that describe the file rather than measure it, left out of the summary. */
export const IDENTITY_FIELDS = new Set(['file', 'kind', 'tool', 'pdf_year', 'text_quality', 'needs_ocr', 'error']);

/** Fields that are a share of a script's own cases, summarised as how many scripts reach `RULE_HOLDS_RATIO`. */
export const RATIO_FIELDS = new Set([
  'scene_heading_caps',
  'scene_heading_int_period',
  'scene_heading_time_of_day',
  'scene_heading_numbers',
  'scene_heading_at_action_col',
  'character_consistency',
  'dialogue_consistency',
  'grid_coverage',
  'transitions_right_aligned',
  'page_numbers',
  'page_number_top',
  'page_number_period',
  'intro_caps',
  'monospace_share',
]);
