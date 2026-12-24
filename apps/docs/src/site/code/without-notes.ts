/** Code without the lines that are for this repository's linter: nobody who copies it has a use for them. */
export const withoutNotes = (code: string): string =>
  code.replaceAll(/^[ \t]*(?:\/\/ biome-ignore .*|\{\/\* biome-ignore .*\*\/\})\n/gm, "");
