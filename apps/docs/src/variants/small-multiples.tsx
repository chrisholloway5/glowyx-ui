import { SmallMultiples } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type smallMultiples from "../content/items/small-multiples.ts";

const weeks = ["W1", "W2", "W3", "W4", "W5"];
const shops = {
  North: [12, 18, 16, 24, 31],
  South: [40, 36, 38, 29, 26],
  West: [8, 9, 14, 13, 17],
};
const orders = Object.entries(shops).flatMap(([shop, counts]) =>
  counts.map((count, i) => ({ shop, week: weeks[i] ?? "", count })),
);

export default function SmallMultiplesVariant({
  chart,
  scale,
  ghost,
  size,
}: CombinationOf<typeof smallMultiples>) {
  return (
    <SmallMultiples
      data={orders}
      index="week"
      groupKey="shop"
      series={[{ key: "count", label: "Orders" }]}
      chart={chart}
      scale={scale}
      ghost={ghost === "with"}
      size={size}
      minWidth="5rem"
      label="Orders by shop"
      locale="en-US"
      className="w-80 max-w-full"
    />
  );
}
