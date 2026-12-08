/** Budgets copied from liquid-os `ingestion-chunking/model/constants.ts`, so a chunk here is sized as it would be there. */
export const CHARS_PER_TOKEN = 4;

/** A scene over this is split; anything under it is never cut. */
export const MAX_TOKENS = 2000;

export const PRECEDING_MIN_CHARS = 200;

/** Scenes are packed into a passage until the next one would take it past this. */
export const TARGET_TOKENS = 1500;

/** Lines that are page furniture, not part of the story. */
export const SKIPPED_KINDS = new Set(['page_number', 'more', 'continued', 'omitted']);
