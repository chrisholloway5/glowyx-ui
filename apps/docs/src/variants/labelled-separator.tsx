import { Separator, SeparatorLabel } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type labelledSeparator from "../content/items/labelled-separator.ts";

export default function LabelledSeparatorVariant({
  variant,
  labelPosition,
  orientation,
}: CombinationOf<typeof labelledSeparator>) {
  return (
    <div className={orientation === "vertical" ? "flex h-32 justify-center" : "w-48"}>
      {labelPosition === "none" ? (
        <Separator variant={variant} orientation={orientation} />
      ) : (
        <Separator variant={variant} orientation={orientation} labelPosition={labelPosition}>
          <SeparatorLabel>or</SeparatorLabel>
        </Separator>
      )}
    </div>
  );
}
