import { RatingSummary, RatingSummaryBars, RatingSummaryScore } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type ratingSummary from "../content/items/rating-summary.ts";

const nothing = () => {};

export default function RatingSummaryVariant({
  layout,
  size,
  state,
}: CombinationOf<typeof ratingSummary>) {
  const empty = state === "no reviews";
  return (
    <RatingSummary
      layout={layout}
      size={size}
      locale="en-US"
      count={empty ? 0 : undefined}
      distribution={{ 5: 218, 4: 62, 3: 19, 2: 0, 1: 13 }}
      className={
        layout === "inline" ? undefined : layout === "split" ? "w-96 max-w-full" : "w-64 max-w-full"
      }
    >
      <RatingSummaryScore />
      {layout !== "inline" && !empty && (
        <RatingSummaryBars
          onValueChange={state === "read only" ? undefined : nothing}
          defaultValue={state === "filtered" ? 4 : null}
        />
      )}
    </RatingSummary>
  );
}
