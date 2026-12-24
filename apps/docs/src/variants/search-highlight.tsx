import { SearchHighlight } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type searchHighlight from "../content/items/search-highlight.ts";

export default function SearchHighlightVariant({
  tone,
  variant,
}: CombinationOf<typeof searchHighlight>) {
  return (
    <SearchHighlight query="paris" tone={tone} variant={variant}>
      A week in Paris
    </SearchHighlight>
  );
}
