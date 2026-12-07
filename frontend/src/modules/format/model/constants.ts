import type { Layout } from '@backend/modules/screenplay-parsing/model/layout.type.ts';
import type { LineKind } from '@backend/modules/screenplay-parsing/model/line-kind.type.ts';

/** CSS pixels per PDF point. */
export const PAGE_SCALE = 1.4;

/** Line boxes are drawn from a baseline, so they reach this share of a line height above it and the rest below. */
export const BOX_ASCENT = 0.8;
export const BOX_DESCENT = 0.25;

/**
 * Red marks what the parser couldn't place. Descriptions follow the Nicholl format guide (Notion, section 1.5).
 */
export const KIND_STYLES: Record<LineKind, { label: string; color: string; description: string; example: string }> = {
  scene_heading: {
    label: 'Scene heading',
    color: 'var(--kind-scene-heading)',
    description:
      'Scene heading, or slugline. Starts a new scene: inside or outside, the place, and when. Shooting scripts add a scene number on each side.',
    example: "INT. GITTES' OFFICE - DAY",
  },
  action: {
    label: 'Action',
    color: 'var(--kind-action)',
    description:
      'What we see and hear, in present tense, across the full width of the page. The only physical description a script has.',
    example: 'Gittes nods, walks on in.',
  },
  character: {
    label: 'Character',
    color: 'var(--kind-character)',
    description:
      'The name of who speaks next, in caps, indented about 3.5". Extensions in parentheses say how: (V.O.) voice-over, (O.S.) off-screen, (CONT\'D) same speaker after an interruption.',
    example: "KNOWLES (CONT'D)",
  },
  parenthetical: {
    label: 'Parenthetical',
    color: 'var(--kind-parenthetical)',
    description: 'A short note between the character name and the dialogue: how a line is said, or a small action while speaking.',
    example: '(yelling to Tony)',
  },
  dialogue: {
    label: 'Dialogue',
    color: 'var(--kind-dialogue)',
    description: 'What the character says. A narrow column, about 35 characters wide, under the character name.',
    example: 'Look! I\'M CLEAN NOW!',
  },
  transition: {
    label: 'Transition',
    color: 'var(--kind-transition)',
    description: 'How one scene passes to the next. Usually pushed to the right margin and ending in "TO:".',
    example: 'CUT TO:',
  },
  page_number: {
    label: 'Page number',
    color: 'var(--kind-pagination)',
    description: 'Top right from page 2, with a period. Not part of the story.',
    example: '2.',
  },
  more: {
    label: '(MORE)',
    color: 'var(--kind-pagination)',
    description: 'Bottom of a page when a speech goes on to the next one. Pagination, not content.',
    example: '(MORE)',
  },
  continued: {
    label: 'CONTINUED',
    color: 'var(--kind-pagination)',
    description: 'Top or bottom of a page in shooting scripts when a scene runs across pages. Pagination, not content.',
    example: 'CONTINUED: (2)',
  },
  omitted: {
    label: 'OMITTED',
    color: 'var(--kind-pagination)',
    description:
      'A scene cut from a shooting script. Its number stays, with OMITTED in place of the scene, so the scenes after it keep their numbers. No content.',
    example: 'G32 OMITTED G32',
  },
  other: {
    label: 'Other',
    color: 'var(--kind-other)',
    description:
      "A line that sits on none of this script's columns, so the parser couldn't type it. Often a heading without INT./EXT., a centered title, or extraction noise: the lines worth checking.",
    example: 'WESTLAKE PARK (McARTHUR PARK)',
  },
};

export const COLUMNS: [keyof Omit<Layout, 'lineHeight'>, LineKind][] = [
  ['action', 'action'],
  ['dialogue', 'dialogue'],
  ['parenthetical', 'parenthetical'],
  ['character', 'character'],
];

/** How the rules panel groups the parser's per-script metrics, in the order of Notion section 1.5. */
export const RULE_GROUPS: [label: string, keys: string[]][] = [
  [
    'Scene headings',
    ['scene_headings', 'scene_heading_caps', 'scene_heading_int_period', 'scene_heading_time_of_day', 'scene_heading_numbers', 'scene_heading_at_action_col', 'uses_combined_int_ext', 'uses_continuous', 'uses_later', 'uses_same'],
  ],
  [
    'Layout',
    ['grid_found', 'grid_order', 'paren_between', 'character_consistency', 'dialogue_consistency', 'grid_coverage', 'dialogue_width_p90', 'action_width_p90', 'lines_per_page', 'monospace_share'],
  ],
  ['Speech', ['uses_contd', 'uses_os', 'uses_vo', 'uses_oc', 'uses_phone', 'uses_prelap', 'intro_caps']],
  ['Transitions', ['transitions', 'transitions_right_aligned', 'starts_fade_in', 'ends_fade_out']],
  ['Shots and camera', ['uses_pov', 'uses_close', 'uses_angle', 'uses_wide', 'uses_insert', 'uses_camera', 'uses_camera_move', 'uses_freeze_slowmo']],
  ['Sequences and on-screen text', ['uses_montage', 'uses_intercut', 'uses_back_to', 'uses_flashback', 'uses_super', 'uses_black', 'uses_sfx', 'act_markers']],
  [
    'Pages and revisions',
    ['pages', 'title_page', 'page_numbers', 'page_number_top', 'page_number_period', 'uses_more', 'uses_continued', 'uses_omitted', 'uses_revision_mark', 'uses_revision_header'],
  ],
];
