import { SCENE_NO, TIME_WORDS } from '../../screenplay-parsing/model/constants.ts';

export const POINTS_PER_INCH = 72;

/** Transitions are pushed to the right margin, about 4.5" right of action in the Nicholl sample. */
export const RIGHT_ALIGNED_MIN_OFFSET_PT = 252;

export const MIN_CHARACTER_LINES_FOR_INTRO = 3;
export const RULE_HOLDS_RATIO = 0.95;
export const MIN_GROUP_SIZE = 5;

export const SCENE_HEADING_PERIOD = /\b(?:INT|EXT|I\/E)\./;
export const SCENE_NUMBER = new RegExp(`^${SCENE_NO}\\s+`);
/** A scene number opening a line, alone in its run or followed by the heading. */
export const LEADING_SCENE_NUMBER = new RegExp(`^${SCENE_NO}(?:\\s+|$)`);
export const TIME_OF_DAY = new RegExp(`[-–—]+\\s*(?:${TIME_WORDS})\\b`, 'i');
export const ENDING = /^(?:FADE OUT|FADE TO BLACK|CUT TO BLACK|THE END)/;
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
