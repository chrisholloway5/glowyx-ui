import { ChangeReview } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type changeReview from "../content/items/change-review.ts";

export default function ChangeReviewVariant({
  view,
  granularity,
  size,
}: CombinationOf<typeof changeReview>) {
  return (
    <ChangeReview
      before="The boat leaves at nine from the old harbour. Bring a coat."
      after="The boat leaves at ten from the new harbour. Bring a warm coat."
      defaultDecisions={{ 1: "accepted" }}
      view={view}
      granularity={granularity}
      size={size}
      className="max-w-96"
    />
  );
}
