import { Progress, ProgressLabel, ProgressValue } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type item from "../content/items/progress.ts";

const values = { running: 40, complete: 100, unknown: null };

export default function ProgressVariant({ state }: CombinationOf<typeof item>) {
  return (
    <Progress value={values[state]} locale="en-US" className="w-56">
      <ProgressLabel>Upload</ProgressLabel>
      <ProgressValue />
    </Progress>
  );
}
