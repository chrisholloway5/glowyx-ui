const edges = [
  "edge-gradient",
  "edge-gradient-soft",
  "edge-shine-top",
  "edge-double",
  "edge-inset",
  "edge-dashed",
  "edge-stitched",
  "edge-dotted",
  "edge-corners",
  "edge-brackets",
  "edge-thick-start",
  "edge-thick-top",
  "edge-notched",
  "edge-hatched",
];
const rules = [
  "rule-fade",
  "rule-fade-start",
  "rule-double",
  "rule-dots",
  "rule-wave",
  "rule-notch",
];

export default function EffectLinesAll() {
  return (
    <div className="flex w-full flex-col gap-10">
      <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        {edges.map((edge) => (
          <li
            key={edge}
            className={`flex h-20 items-center justify-center rounded-lg bg-card p-3 text-center text-card-foreground text-sm ${edge}`}
          >
            {edge.replace("edge-", "")}
          </li>
        ))}
      </ul>
      <ul className="flex flex-col gap-6">
        {rules.map((rule) => (
          <li key={rule} className="flex flex-col gap-3 text-sm">
            {rule}
            <hr className={rule} />
          </li>
        ))}
      </ul>
    </div>
  );
}
