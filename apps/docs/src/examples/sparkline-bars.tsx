import { Sparkline } from "glowyx-ui";

const signups = [31, 28, 35, 42, 38, 45, 51, 47, 40, 52, 58, 64];

export default function SparklineBars() {
  return (
    <p className="flex flex-wrap items-center gap-3">
      <span className="text-2xl font-semibold tabular-nums">64</span>
      <Sparkline variant="bar" data={signups} label="Sign-ups in twelve weeks, rising" />
      <span className="text-muted-foreground text-sm">sign-ups this week</span>
    </p>
  );
}
