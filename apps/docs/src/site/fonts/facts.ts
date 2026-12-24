/** What the site knows of a font's files, from scripts/docs/font-files.json. */
export interface FontFileFacts {
  /** The version of its npm package. */
  version: string;
  /** How many files the site has of it, and their bytes together. */
  files: number;
  bytes: number;
  /** The file with all axes, which is asked for when somebody moves one. */
  axesBytes?: number;
  /** What it can write, as signs.ts reads it. */
  signs: string;
}
