import { Heatmap } from "glowyx-ui";

const guesses = [
  { key: "invoice", label: "Invoice" },
  { key: "receipt", label: "Receipt" },
  { key: "contract", label: "Contract" },
  { key: "letter", label: "Letter" },
] as const;

const documents = [
  { truth: "Invoice", invoice: 182, receipt: 14, contract: 2, letter: 1 },
  { truth: "Receipt", invoice: 21, receipt: 158, contract: 0, letter: 3 },
  { truth: "Contract", invoice: 3, receipt: 0, contract: 94, letter: 12 },
  { truth: "Letter", invoice: 1, receipt: 2, contract: 17, letter: 121 },
];

export default function HeatmapConfusion() {
  return (
    <Heatmap
      data={documents}
      index="truth"
      series={guesses}
      columnGroups={[{ label: "Sorted as", span: 4 }]}
      showValues="always"
      totals="both"
      size="lg"
      scale={{ method: "sqrt" }}
      valueLabel={{ one: "{value} document", other: "{value} documents" }}
      label="What each document was sorted as"
      indexLabel="Really is"
      locale="en-US"
      className="w-full max-w-lg"
    />
  );
}
