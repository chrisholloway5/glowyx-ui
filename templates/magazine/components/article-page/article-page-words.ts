/**
 * The words of the page itself. They stand apart from the article, as a part that runs in the browser needs one
 * of them, and would bring everything that is in the same file.
 */
export const labels = {
  /** The name of the list of headings, beside the text or above it. */
  contents: "In this piece",
  part: (part: number, parts: number) => `Part ${part} of ${parts}`,
  /** Before the day of the last change, which shows if that was more than a day after the first. */
  updated: "Updated",
  minutes: (minutes: number) => `${minutes} min read`,
  /** Beside the title, for a piece that something had to be put right in. It leads to the foot. */
  corrected: "What we put right",
  /** The name of a list of several topics, for a screen reader. */
  topics: "Topics",
  /** Above the footnotes, and what a screen reader hears at them. */
  notes: "Notes",
  note: "Note",
  allNotes: "All notes",
  backToText: (note: string, place: number | undefined) =>
    place === undefined
      ? `Back to note ${note} in the text`
      : `Back to note ${note}, place ${place}`,
  corrections: "Put right",
  /** The name of the buttons, for a screen reader, and what each of them does. */
  share: "Share this piece",
  shareDevice: "Share",
  copy: "Copy link",
  copied: "Link copied",
  notCopied: "Not copied",
  email: "Send by email",
  /** The sign beside a heading. */
  copyHeading: "Copy link to this part",
  /** The name of the two links to the parts before and after, for a screen reader. */
  series: "The other parts",
};

/** The language of the dates. */
export const locale = "en-GB";
