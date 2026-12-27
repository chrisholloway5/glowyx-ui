/** Everything that writes routes or generated/. A new writer is a file here and a line in this list. */
import { blockPages } from "./block.ts";
import { changelogPages } from "./changelog.ts";
import { drawnPages } from "./drawn.ts";
import { fontPages } from "./font.ts";
import { guidePages } from "./guides.ts";
import { helperPages } from "./helpers.ts";
import { hookPages } from "./hook.ts";
import { iconPages } from "./icons.ts";
import { navList } from "./nav.ts";
import { overviewPages } from "./overview.ts";
import { panels } from "./panels.ts";
import { pictureList } from "./pictures.ts";
import { searchStart } from "./search.ts";
import { templatePages } from "./template.ts";
import { themePages } from "./theme.ts";
import { themeData } from "./theme-data.ts";
import type { PageWriter } from "./types.ts";
import { variablePages } from "./variables.ts";
import { wordList } from "./words.ts";

export const pageWriters = {
  drawn: drawnPages,
  hook: hookPages,
  helpers: helperPages,
  panels,
  overview: overviewPages,
  nav: navList,
  search: searchStart,
  block: blockPages,
  template: templatePages,
  theme: themePages,
  "theme-data": themeData,
  variables: variablePages,
  font: fontPages,
  icons: iconPages,
  guides: guidePages,
  changelog: changelogPages,
  pictures: pictureList,
  words: wordList,
} as const satisfies Readonly<Record<string, PageWriter>>;
