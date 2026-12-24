import { Sparkline } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type item from "../content/items/sparkline.ts";

const sales = [1480, 1620, 1550, 1790, 1860, 2040, 2140];

export default function SparklineVariant({ area }: CombinationOf<typeof item>) {
  return <Sparkline data={sales} area={area} />;
}
