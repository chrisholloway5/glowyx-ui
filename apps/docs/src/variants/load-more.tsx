"use client";

import { LoadMore } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type loadMore from "../content/items/load-more.ts";

export default function LoadMoreVariant({ variant, state }: CombinationOf<typeof loadMore>) {
  return (
    <LoadMore
      variant={variant}
      loading={state === "loading"}
      error={state === "error"}
      hasMore={state !== "end"}
      loaded={state === "end" ? 312 : 40}
      total={312}
      className="w-72"
      onLoadMore={async () => {}}
    />
  );
}
