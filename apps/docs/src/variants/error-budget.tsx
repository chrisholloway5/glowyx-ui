import { ErrorBudget } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type item from "../content/items/error-budget.ts";

const bad = { calm: 3, over: 20 };

export default function ErrorBudgetVariant({ size, state }: CombinationOf<typeof item>) {
  return (
    <ErrorBudget
      label="May"
      target={0.999}
      window={{ from: "2026-05-01", to: "2026-06-01" }}
      points={
        state === "empty" || state === "loading"
          ? []
          : [5, 10, 15].map((day) => ({ at: Date.UTC(2026, 4, day), bad: bad[state], total: 7200 }))
      }
      loading={state === "loading"}
      size={size}
      locale="en-US"
      className="w-72"
    />
  );
}
