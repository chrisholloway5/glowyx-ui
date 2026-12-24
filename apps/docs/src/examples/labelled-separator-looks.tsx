import { Separator, SeparatorLabel } from "glowyx-ui";

const looks = [
  { variant: "solid", labelPosition: "start", label: "Details" },
  { variant: "dashed", labelPosition: "center", label: "Tear here" },
  { variant: "fade", labelPosition: "end", label: "Page 2" },
] as const;

export default function LabelledSeparatorLooks() {
  return (
    <div className="flex w-full max-w-sm flex-col gap-8">
      {looks.map(({ variant, labelPosition, label }) => (
        <Separator key={variant} variant={variant} labelPosition={labelPosition}>
          <SeparatorLabel>{label}</SeparatorLabel>
        </Separator>
      ))}
      <Separator variant="dashed" />
      <Separator variant="fade" />
    </div>
  );
}
