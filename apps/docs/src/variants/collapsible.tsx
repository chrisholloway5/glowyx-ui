import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type item from "../content/items/collapsible.ts";

export default function CollapsibleVariant({ open, state }: CombinationOf<typeof item>) {
  return (
    <Collapsible defaultOpen={open === "open"} disabled={state === "disabled"} className="w-56">
      <CollapsibleTrigger>Items in the order</CollapsibleTrigger>
      <CollapsibleContent>
        <p className="pt-2 text-sm">Notebook, pen set, desk lamp</p>
      </CollapsibleContent>
    </Collapsible>
  );
}
