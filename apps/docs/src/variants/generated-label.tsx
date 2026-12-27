import { GeneratedLabel } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type generatedLabel from "../content/items/generated-label.ts";

export default function GeneratedLabelVariant({
  variant,
  size,
  state,
}: CombinationOf<typeof generatedLabel>) {
  return <GeneratedLabel variant={variant} size={size} state={state} reviewedBy="Mara Lind" />;
}
