import { SequenceDiagram } from "../../src/components/charts/sequence-diagram.js";
import type { SequenceStep } from "../../src/lib/sequence-diagram-rows.js";

const actors = ["Browser", "Server", "Database", "Mail"].map((label) => ({ id: label, label }));
const steps: SequenceStep[] = [
  { from: "Browser", to: "Server", text: "A question that is a good deal longer than its line" },
  { from: "Server", to: "Mail", text: "One that goes past somebody who is busy with it" },
  { from: "Server", to: "Database", text: "Find" },
  { from: "Database", to: "Browser", text: "Straight back past the server", kind: "answer" },
  { from: "Mail", to: "Mail", text: "Sorts it into a folder" },
  {
    group: "loop",
    label: "until it works",
    steps: [{ group: "if", label: "late", steps: [{ from: "Server", to: "Mail", text: "Again" }] }],
  },
  { from: "Server", to: "Browser", text: "Averyveryverylongwordwithoutaspace", kind: "answer" },
];

export function Columns() {
  return <SequenceDiagram label="Texts" actors={actors} steps={steps} />;
}

export function Long() {
  return (
    <SequenceDiagram
      label="Long"
      onActiveChange={() => {}}
      actors={actors}
      steps={Array.from({ length: 40 }, (_, i) => ({
        from: i % 2 ? "Server" : "Browser",
        to: i % 2 ? "Browser" : "Server",
        text: `Step ${i + 1}`,
      }))}
    />
  );
}
