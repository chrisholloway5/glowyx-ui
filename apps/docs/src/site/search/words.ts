import type { Folder } from "./rows";

/** What the pieces in a folder are called. The heading over them is the second word, with a capital. */
export const nouns: Readonly<Record<Folder, readonly [one: string, several: string]>> = {
  components: ["component", "components"],
  hooks: ["hook", "hooks"],
  templates: ["template", "templates"],
  blocks: ["section", "sections"],
  icons: ["icon", "icons"],
  themes: ["theme", "themes"],
  fonts: ["font", "fonts"],
  pages: ["page", "pages"],
};

export const headingOf = (folder: Folder): string => {
  const [, several] = nouns[folder];
  return several.charAt(0).toUpperCase() + several.slice(1);
};

/** The same on every machine: the words around it are English. */
export const inFigures = (count: number): string => count.toLocaleString("en-US");

export const countOf = (folder: Folder, count: number): string =>
  `${inFigures(count)} ${nouns[folder][count === 1 ? 0 : 1]}`;
