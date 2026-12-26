import { SidewaysScroll, SidewaysScrollItem } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type sidewaysScroll from "../content/items/sideways-scroll.ts";

export default function SidewaysScrollVariant(props: CombinationOf<typeof sidewaysScroll>) {
  return (
    <SidewaysScroll
      {...props}
      label="Boats"
      header={<p className="font-semibold">Our boats</p>}
      className="w-72"
    >
      {["Petrel", "Heron", "Osprey"].map((boat) => (
        <SidewaysScrollItem
          key={boat}
          className="w-40 rounded-lg border border-border bg-card p-4 text-card-foreground"
        >
          {boat}
        </SidewaysScrollItem>
      ))}
    </SidewaysScroll>
  );
}
