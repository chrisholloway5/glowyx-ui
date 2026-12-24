import { CauseDiagram } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type item from "../content/items/cause-diagram.ts";

export default function CauseDiagramVariant({ mark, ...look }: CombinationOf<typeof item>) {
  return (
    <CauseDiagram
      {...look}
      problem="Late orders"
      causes={[
        { id: "people", label: "People", items: [{ label: "New packers", mark }] },
        { id: "stock", label: "Stock", items: ["Wrong counts"] },
      ]}
      className={look.layout === "list" ? "w-72" : "w-176 max-w-full"}
    />
  );
}
