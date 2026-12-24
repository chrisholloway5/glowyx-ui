import { Progress, Sparkline, Stat, StatChange, StatChart, StatLabel, StatValue } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type stat from "../content/items/stat.ts";

const changes = {
  "up-good": { value: 0.12, good: "up" },
  "up-bad": { value: 0.12, good: "down" },
  "down-good": { value: -0.12, good: "down" },
  "down-bad": { value: -0.12, good: "up" },
  none: { value: 0, good: "up" },
} as const;

export default function StatVariant({
  surface,
  size,
  change,
  chart,
  state,
}: CombinationOf<typeof stat>) {
  return (
    <Stat surface={surface} size={size} loading={state === "loading"} className="w-44">
      <StatLabel>Errors</StatLabel>
      <StatValue value={1284} />
      <StatChange {...changes[change]} from="in May" />
      {chart !== "none" && (
        <StatChart>
          {chart === "sparkline" ? (
            <Sparkline data={[4, 6, 5, 8, 7, 9]} />
          ) : (
            <Progress value={60} aria-label="Share of the limit" />
          )}
        </StatChart>
      )}
    </Stat>
  );
}
