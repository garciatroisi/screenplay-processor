/** A scene: from one heading to the next. */
export type Scene = {
  /** 1-based order in the script. */
  index: number;
  /** The number printed on the heading, in shooting scripts. */
  number: string | null;
  heading: string;
  intExt: 'INT' | 'EXT' | 'INT/EXT' | null;
  location: string;
  /** The time of day or continuity word closing the heading (`DAY`, `CONTINUOUS`); null when there is none. */
  time: string | null;
  /** Where the heading is: 0-based page, and line within that page. */
  start: { page: number; line: number };
  /** 0-based, inclusive. */
  lastPage: number;
  /** Who speaks in the scene, in order of first line, without their extensions. */
  cast: string[];
};
