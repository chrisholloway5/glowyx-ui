import { PullQuote } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type pullQuote from "../content/items/pull-quote.ts";

export default function PullQuoteVariant({ side, size, variant }: CombinationOf<typeof pullQuote>) {
  return (
    // The container is what the wide one may reach out into.
    <div className="@container w-88 max-w-full">
      <div className="mx-auto flow-root w-56 max-w-full text-sm leading-6">
        <PullQuote side={side} size={size} variant={variant}>
          We bake less now.
        </PullQuote>
        <p>The list of twenty loaves became a list of five.</p>
      </div>
    </div>
  );
}
