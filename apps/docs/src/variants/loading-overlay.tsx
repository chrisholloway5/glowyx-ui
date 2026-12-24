import { LoadingOverlay } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type loadingOverlay from "../content/items/loading-overlay.ts";

export default function LoadingOverlayVariant({
  variant,
  indicator,
}: CombinationOf<typeof loadingOverlay>) {
  return (
    <LoadingOverlay
      loading
      delay={0}
      variant={variant}
      indicator={indicator === "bar" ? "bar" : "spinner"}
      showLabel={indicator === "spinner with label"}
      className="w-56 rounded-lg border border-border bg-card p-4 text-sm"
    >
      <p>The boat leaves at nine and comes back before dark. Bring a coat and something to eat.</p>
    </LoadingOverlay>
  );
}
