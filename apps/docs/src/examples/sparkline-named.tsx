import { Sparkline } from "glowyx-ui";

const minutes = [31, 28, 34, 30, 26, 22, 24, 19, 17, 18];

export default function SparklineNamed() {
  return (
    <p className="flex flex-wrap items-center gap-3">
      <span className="font-medium">Time to answer</span>
      <Sparkline
        variant="step"
        target={20}
        data={minutes}
        summary
        format={{ style: "unit", unit: "minute", unitDisplay: "long" }}
      />
      <span className="text-muted-foreground text-sm">18 min, and 20 is the goal</span>
    </p>
  );
}
