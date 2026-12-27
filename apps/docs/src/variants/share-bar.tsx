import { ShareBar } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type shareBar from "../content/items/share-bar.ts";

const files = [
  { kind: "Photos", size: 46 },
  { kind: "Films", size: 24 },
  { kind: "Mail", size: 12 },
];

export default function ShareBarVariant({
  size,
  legend,
  patterns,
  state,
}: CombinationOf<typeof shareBar>) {
  return (
    <ShareBar
      data={state === "empty" ? [] : files}
      index="kind"
      series={{ key: "size", label: "Size" }}
      total={state === "empty" ? undefined : state === "over" ? 75 : 100}
      size={size}
      legend={legend}
      patterns={patterns}
      labels
      value={state === "selected" ? "Films" : undefined}
      format={{ style: "unit", unit: "gigabyte" }}
      label="Storage"
      locale="en-US"
      className="w-96 max-w-full"
    />
  );
}
