import { Progress, ProgressLabel, ProgressValue } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type item from "../content/items/progress.ts";

const values = { running: 40, complete: 100, unknown: null };
const steps = { running: 2, complete: 5, unknown: null };

export default function ProgressVariant({ state, size, tone, kind }: CombinationOf<typeof item>) {
  return (
    <Progress
      value={kind === "steps" ? steps[state] : values[state]}
      steps={kind === "steps" ? 5 : undefined}
      buffer={kind === "buffer" ? 70 : undefined}
      size={size}
      tone={tone}
      locale="en-US"
      className="w-56"
    >
      <ProgressLabel>Upload</ProgressLabel>
      <ProgressValue />
    </Progress>
  );
}
