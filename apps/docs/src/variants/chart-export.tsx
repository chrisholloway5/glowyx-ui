import { ChartExport } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type item from "../content/items/chart-export.ts";

export default function ChartExportVariant({
  trigger,
  variant,
  size,
  state,
}: CombinationOf<typeof item>) {
  return (
    <ChartExport trigger={trigger} variant={variant} size={size} disabled={state === "disabled"} />
  );
}
