import { ModelMark, ResponseComparison, ResponseComparisonItem } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type responseComparison from "../content/items/response-comparison.ts";

export default function ResponseComparisonVariant({
  layout,
  size,
  blind,
  state,
}: CombinationOf<typeof responseComparison>) {
  return (
    <ResponseComparison
      layout={layout}
      size={size}
      blind={blind === "on"}
      value={state === "chosen" ? "nova-3" : null}
      className={layout === "tabs" ? "w-80 max-w-full" : "w-[41rem] max-w-full"}
    >
      <ResponseComparisonItem
        value="nova-3"
        label="Nova 3"
        mark={<ModelMark name="Nova 3" size="sm" />}
        meta="3.1 s"
      >
        Water them deeply every few days, since the roots follow the water down.
      </ResponseComparisonItem>
      <ResponseComparisonItem
        value="atlas-mini"
        label="Atlas Mini"
        mark={<ModelMark name="Atlas Mini" size="sm" />}
        status={state === "running" ? "running" : "done"}
        meta="0.8 s"
      >
        Every day in summer.
      </ResponseComparisonItem>
    </ResponseComparison>
  );
}
