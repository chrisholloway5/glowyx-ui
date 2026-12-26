/**
 * The words of the page itself. They stand apart from the pieces, as the line at the head runs in the browser,
 * and would bring everything that is in the same file.
 */
export const labels = {
  /** At the head: how old the page is. Below a header that has the date, write the time alone. */
  asOf: (time: string, day: string) => `As of ${time} on ${day}`,
  /** In its place, once more has come out. */
  fresh: (count: number, time: string) =>
    count === 1 ? `1 new piece since ${time}` : `${count} new pieces since ${time}`,
  show: "Show them",
  /** Beside the time of a change. */
  updated: "Updated",
  /** The names of the two lists with the lead, for a screen reader and for the eye. */
  updates: "What has changed",
  beside: "More on this",
  briefs: "In brief",
  allBriefs: "All briefs",
  opinions: "In our opinion, and yours",
  minutes: (minutes: number) => `${minutes} min read`,
  /** As long as nothing has come out. */
  none: "Nothing has come out yet.",
};

/** The language of the dates. */
export const locale = "en-GB";
