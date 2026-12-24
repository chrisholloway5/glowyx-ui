/** In thousands of bytes, as the site counts everywhere, and Vite when it builds. */
export const inKb = (bytes: number) => Math.round(bytes / 1000);

/** What the site knows of a font's files, from scripts/docs/font-files.json. */
export interface FontFileFacts {
  /** The version of its npm package. */
  version: string;
  /** How many files the site has of it, and their bytes together. */
  files: number;
  bytes: number;
  /** The file with all axes, which is asked for when somebody moves one. */
  axesBytes?: number;
  /** The italics for Latin letters, which are asked for when somebody wants to see them. */
  italicBytes?: number;
  /**
   * What the letters of the script that it is made for weigh, when that isn't Latin. Of a font in a
   * hundred files it is the usual file.
   */
  ownBytes?: number;
  /** What it can write, as signs.ts reads it. */
  signs: string;
}
