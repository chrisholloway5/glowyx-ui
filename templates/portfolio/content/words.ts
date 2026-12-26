/** The small words of all pages: above lists, on buttons, in the margin. For another language, begin here. */

/** What screen readers and browsers take the site for. */
export const language = "en";
/** How a day is written: "November 8, 2026". */
export const locale = "en-US";

export const words = {
  /** The name of the menu, for a screen reader. */
  menu: "Main",

  lately: "Lately",
  allWorks: "All works",
  allNotes: "All notes",

  /** "6 works, 2023 to 2026" */
  works: (count: number) => `${count} ${count === 1 ? "work" : "works"}`,
  years: (first: number, last: number) => (first === last ? `${first}` : `${first} to ${last}`),
  /** The first word of the filter, and the name of all of it. */
  everything: "Everything",
  show: "Show",

  picturesOf: (title: string) => `Pictures of ${title}`,
  next: "Next",

  inShort: "In short",
  chosenWorks: "Chosen works",
  worksFor: "for",
  print: "Print or save as PDF",
  howLong: "How long it takes",
  ask: "Ask me for one",

  newer: "Newer",
  older: "Older",
  moreNotes: "More notes",
  noNotes: { title: "No notes yet", text: "The first one is being written." },

  studio: "Studio",
  time: "Time",
  andThen: "And then",
  form: {
    name: "Write to me",
    topic: "What is it?",
    budget: "Budget",
    day: "When does it have to be there?",
    dayHint: "Leave it empty if there is no hurry.",
    letter: "Your letter",
    files: "Files",
    send: "Send the letter",
    sent: "I have your letter",
    privacy: "What you write is only for my answer.",
  },
};
