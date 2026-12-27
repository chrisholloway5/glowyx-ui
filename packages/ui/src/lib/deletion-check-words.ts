import type { DeletionCheckLabels } from "../components/ui/deletion-check.js";

const words = { delete: "Delete along", move: "Move to another", keep: "Keep" };
/** The English words of Deletion Check. */
export const deletionCheckWords: DeletionCheckLabels = {
  title: (name) => `Delete ${name}?`,
  looking: "Looking for what belongs to it",
  clear: (kind) => `Nothing else hangs on this ${kind}.`,
  links: "What belongs to it",
  count: (count, label) => `${count} ${label}`,
  way: (way) => words[way],
  examples: "Show examples",
  more: (count) => `and ${count} more`,
  blocked: "It can’t be deleted yet",
  until: (date) => `Until ${date}`,
  from: (date) => `It may be deleted from ${date}`,
  archive: "Archive instead",
  lookFailed: "Couldn’t look for what belongs to it",
  retry: "Try again",
  choose: (label) => `Choose what happens to the ${label}`,
  target: (label) => `Choose where the ${label} go`,
  type: (text) => `Type ${text} to confirm`,
  mismatch: (text) => `This doesn’t match ${text}`,
  delete: "Delete",
  cancel: "Cancel",
  failed: "That didn’t work. Try again.",
};
