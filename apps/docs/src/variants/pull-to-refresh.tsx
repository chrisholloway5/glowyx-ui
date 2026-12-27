import { PullToRefresh, PullToRefreshButton } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type pullToRefresh from "../content/items/pull-to-refresh.ts";

export default function PullToRefreshVariant({
  variant,
  button,
  state,
}: CombinationOf<typeof pullToRefresh>) {
  return (
    <PullToRefresh
      variant={variant}
      button={button}
      refreshing={state === "refreshing"}
      onRefresh={async () => {}}
      header={
        button === "none" ? (
          <PullToRefreshButton variant="outline">Look again</PullToRefreshButton>
        ) : null
      }
      className="w-56 max-w-full"
    >
      <p className="border-border border-t py-3 text-sm">The ferry leaves at nine.</p>
    </PullToRefresh>
  );
}
