import type { BulkResultLabels } from "../components/ui/bulk-result.js";

/** The English words of Bulk Result. */
export const bulkResultWords: BulkResultLabels = {
  summary: (text, values, verb) => {
    if (values.done + values.skipped + values.failed === 0) return "Nothing was done";
    const parts = [`${text.done} ${verb.done}`];
    if (values.skipped) parts.push(`${text.skipped} left out`);
    if (values.failed) parts.push(`${text.failed} ${verb.failed}`);
    return parts.join(", ");
  },
  group: (cause, count, text) => `${cause}, ${text} ${count === 1 ? "record" : "records"}`,
  noCause: "No reason given",
  skipped: "Left out",
  retry: (count, text) => (count === 1 ? "Try this one again" : `Try these ${text} again`),
  retrying: "Trying again",
  again: (done, failed) => `${done} more done, ${failed} still failed`,
  copy: "Copy the list",
  copied: "Copied",
  notCopied: "Not copied",
  save: "Save as a file",
  close: "Close",
  columns: { name: "Name", result: "Result", cause: "Reason" },
  status: { done: "Done", skipped: "Left out", failed: "Failed" },
  failed: "That didn’t work. Try again.",
};
