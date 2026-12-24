import { LoadState } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type loadState from "../content/items/load-state.ts";

const states = {
  ready: { status: "success" },
  loading: { status: "pending" },
  refetching: { status: "success", refetching: true },
  empty: { status: "success", isEmpty: true },
  error: { status: "error" },
  // Nobody has seen this content arrive, so it says itself that it came at some time.
  stale: { status: "error", updatedAt: Date.UTC(2026, 11, 24, 12) },
} as const;

export default function LoadStateVariant({
  state,
  skeleton,
  size,
}: CombinationOf<typeof loadState>) {
  return (
    <LoadState
      label="Tasks"
      {...states[state]}
      skeleton={skeleton}
      size={size}
      rows={skeleton === "cards" ? 1 : 3}
      delay={0}
      onRetry={() => {}}
      locale="en-GB"
      className={size === "sm" ? "w-64 max-w-full text-[0.8125rem]" : "w-64 max-w-full text-sm"}
    >
      <ul>
        <li className="py-2">Fix the footer on phones</li>
        <li className="py-2">Write the release notes</li>
      </ul>
    </LoadState>
  );
}
