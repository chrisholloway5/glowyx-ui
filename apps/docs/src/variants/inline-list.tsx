import { InlineList } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type inlineList from "../content/items/inline-list.ts";

export default function InlineListVariant({ type, more }: CombinationOf<typeof inlineList>) {
  return (
    <div className="text-sm">
      <InlineList
        type={type}
        locale="en-GB"
        items={["Oak", "Ash", "Elm", "Yew"]}
        max={more === "none" ? undefined : 2}
        more={more === "button" ? "button" : "text"}
      />
    </div>
  );
}
