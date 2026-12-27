import type { DryRunLabels } from "../components/ui/dry-run.js";

const verbs = { add: "adds", change: "changes", remove: "removes", skip: "leaves out" };
const records = (count: string, value: number) => `${count} ${value === 1 ? "record" : "records"}`;
const words = { add: "Add", change: "Change", remove: "Remove", skip: "Leave out" };
/** The English words of Dry Run. */
export const dryRunWords: DryRunLabels = {
  summary: (parts) => {
    const text = parts.map(({ kind, text }) => `${verbs[kind]} ${text}`).join(", ");
    return text.charAt(0).toUpperCase() + text.slice(1);
  },
  kind: (kind) => words[kind],
  all: "All",
  filter: "Show",
  list: "Planned changes",
  untouched: "Nothing has been changed yet",
  running: "Under way",
  planning: "Working out what would happen",
  nothing: "Nothing to do: no record would change",
  outdated: "The data changed meanwhile",
  error: "What would happen couldn’t be worked out",
  planAgain: "Work it out again",
  more: "Show more",
  listed: (listed, count) => `Lists ${listed} of ${count}`,
  held: "More than expected",
  overRemove: (count, limit, value) =>
    `Removes ${records(count, value)}, and ${limit} is the limit`,
  overChange: (count, limit, value) =>
    `Changes ${records(count, value)}, and ${limit} is the limit`,
  overShare: (count, total) => `Touches ${count} of ${total} records`,
  overExpected: (count, expected, value) =>
    `Touches ${records(count, value)}, and ${expected} were expected`,
  type: (count) => `Type ${count} to go on`,
  missing: (count) => `Type ${count} in the field to go on`,
  ran: "Started",
  failed: "That didn’t work. Try again.",
};
