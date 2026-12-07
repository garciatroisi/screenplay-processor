/**
 * Centralized tooltip timing configuration
 *
 * UX Research Notes:
 * - 400ms is the sweet spot: fast enough to feel responsive,
 *   slow enough to avoid accidental triggers during mouse traversal
 * - Touch devices use long-press at 300ms (iOS/Android standard)
 */

export const TOOLTIP_CONFIG = {
  /** Quick feedback for expert UI elements */
  DELAY_QUICK: 200,

  /** Recommended default for "smart" tooltips */
  DELAY_STANDARD: 400,

  /** For touch devices or very dense UIs */
  DELAY_LONG: 600,

  /** Mobile long-press threshold */
  TOUCH_LONG_PRESS: 300,

  /** Animation exit duration in ms */
  EXIT_DURATION: 150,
} as const;
