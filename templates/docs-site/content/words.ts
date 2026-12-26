/** The small words of the site: what stands on buttons, above lists and in the title block. */
export const words = {
  /** Above the version, in the strip at the top. */
  version: "Version",
  chooseVersion: "Choose a version of the handbook",
  /** Below a version that lacks the sheet one is reading. */
  notInVersion: (first: string) => `Hasn't got this sheet. Begins with ${first}`,
  search: "Search the handbook",
  /** On what `Search` opens, before anybody types. */
  searchHint: "Words, a command, or an option",
  searchEmpty: (query: string) => `Nothing for “${query}”. Try one word less.`,
  searchGuessed: (words: string) => `Nothing for exactly that. This is for “${words}”.`,
  searchFailed: "The search could not be loaded. Look whether you are online.",
  menu: "Contents",
  handbook: "Handbook",
  contents: "On this sheet",
  languages: "Language",
  notes: { note: "Note", tip: "Tip", warning: "Take care", caution: "Danger" },
  /** Above a sheet of an older version. */
  older: (version: string) => `This sheet is for version ${version}.`,
  newer: (version: string) => `Read it for ${version}`,

  /** For an address such as /docs/guides, before the link to the first sheet there. */
  folder: "This is a part of the handbook. It begins with",

  /** In the title block below each sheet. */
  sheet: "Sheet",
  sheetOf: (place: number, all: number) => `${place} of ${all}`,
  title: "Title",
  changed: "Last change",
  plainText: "Plain text",
  plainTextLink: "Open as Markdown",
  helpful: "Did this sheet help?",
  missing: "What was missing?",
  /** Below the box, since people write more than they should. */
  missingHint: "Please no names and no addresses",
  thanks: "Thank you. The next one who reads this will be better off.",
  previous: "Sheet before",
  next: "Next sheet",
  way: "Sheets before and after",

  /** At the foot of every page. */
  mistake: "Found a mistake?",
  feed: "Follow the versions",
  sample: (name: string) =>
    `${name} doesn't exist. This handbook is a sample to put your own in its place.`,
};

/** The language of the site, and how it writes a date. */
export const language = "en";
export const locale = "en-US";
