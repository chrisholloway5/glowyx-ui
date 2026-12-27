import { Countdown } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type item from "../content/items/countdown.ts";

const units = {
  "days-to-seconds": ["day", "hour", "minute", "second"],
  "hours-to-seconds": ["hour", "minute", "second"],
  minutes: ["minute"],
} as const;

const start = Date.now();
const left = {
  running: { "days-to-seconds": 187_929, "hours-to-seconds": 15_129, minutes: 2_520 },
  ended: { "days-to-seconds": 0, "hours-to-seconds": 0, minutes: 0 },
};

export default function CountdownVariant({
  variant,
  size,
  units: shown,
  state,
}: CombinationOf<typeof item>) {
  return (
    <Countdown
      aria-label={`Countdown, ${variant}, ${size}, ${shown}, ${state}`}
      variant={variant}
      size={size}
      units={units[shown]}
      to={state === "waiting" ? null : start + left[state][shown] * 1000}
      from={start - 100_000_000}
    />
  );
}
