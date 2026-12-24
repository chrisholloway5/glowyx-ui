import { SequenceDiagram } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type item from "../content/items/sequence-diagram.ts";

export default function SequenceDiagramVariant({
  numbers,
  activations,
  layout,
  kind,
  size,
}: CombinationOf<typeof item>) {
  return (
    <SequenceDiagram
      label="Placing an order"
      actors={[
        { id: "shop", label: "Shop" },
        { id: "stock", label: "Stock" },
      ]}
      steps={[
        { from: "shop", to: "stock", text: "Is it there?" },
        { from: "stock", to: "shop", text: "Two left", kind },
        { from: "stock", to: "shop", text: "Reserved", kind: "answer" },
      ]}
      numbers={numbers === "on"}
      activations={activations === "on"}
      layout={layout}
      size={size}
      className={layout === "list" ? "w-72" : "w-128 max-w-full"}
    />
  );
}
