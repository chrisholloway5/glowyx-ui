import { Sparkline } from "glowyx-ui";

const sales = [1480, 1620, 1550, 1790, 1860, 2040, 2140];

export default function SparklineBasic() {
  return (
    <p className="flex flex-wrap items-center gap-3">
      <span className="text-2xl font-semibold tabular-nums">$12,480</span>
      <Sparkline data={sales} />
      <span className="text-muted-foreground text-sm">up 8% on last week</span>
    </p>
  );
}
