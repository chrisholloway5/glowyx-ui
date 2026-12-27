import { RefreshControl } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type entry from "../content/items/refresh-control.ts";

const refresh = () => {};
const threeMinutesAgo = "2026-12-24T09:57:00Z";

export default function RefreshControlVariant({ size, variant, age }: CombinationOf<typeof entry>) {
  return (
    <RefreshControl
      size={size}
      variant={variant}
      onRefresh={refresh}
      updatedAt={threeMinutesAgo}
      now="2026-12-24T10:00:00Z"
      staleAfter={age === "old" ? 60 : undefined}
      showAge={age !== "hidden"}
      disabled={age === "disabled"}
      locale="en-US"
    />
  );
}
