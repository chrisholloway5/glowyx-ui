import { PieProgressIcon } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type pieProgressIcon from "../content/items/pie-progress-icon.ts";

export default function PieProgressIconVariant({
  value,
  steps,
  ...props
}: CombinationOf<typeof pieProgressIcon>) {
  return (
    <PieProgressIcon
      value={value === "done" ? 1 : Number(value) / 100}
      steps={steps === "4" ? 4 : undefined}
      {...props}
    />
  );
}
