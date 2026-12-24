import { FitText } from "glowyx-ui";

const figures = [
  { label: "Seats left", value: "42" },
  { label: "Steps this week", value: "61,408" },
  { label: "Next train", value: "Platform 3 in 12 min" },
];

export default function FitTextTile() {
  return (
    <dl className="grid w-full max-w-xl grid-cols-1 gap-4 sm:grid-cols-3">
      {figures.map(({ label, value }) => (
        <div
          key={label}
          className="flex h-40 flex-col rounded-xl border border-border bg-card p-4 text-card-foreground"
        >
          <dt className="text-muted-foreground text-sm">{label}</dt>
          <dd className="mt-2 min-h-0 flex-1">
            <FitText by="box" max={88} className="tabular-nums">
              {value}
            </FitText>
          </dd>
        </div>
      ))}
    </dl>
  );
}
