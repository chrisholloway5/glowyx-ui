import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "sequence-diagram-rows",
  title: "Sequence Diagram Rows",
  description: "The words of a sequence diagram, and its rows, columns and bars from its steps.",
  exports: [
    "SequenceActor",
    "SequenceDiagramText",
    "SequenceGroup",
    "SequenceMessage",
    "SequenceMessageKind",
    "SequenceNote",
    "SequenceStep",
  ],
} as const satisfies Item;
