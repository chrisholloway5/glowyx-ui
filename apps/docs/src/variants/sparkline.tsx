import { Sparkline } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type item from "../content/items/sparkline.ts";

const balance = [14, 22, -6, 18, 9, -12, 0, 16, 27, 21];

export default function SparklineVariant({
  variant,
  mark,
  context,
  size,
}: CombinationOf<typeof item>) {
  return (
    <Sparkline
      data={balance}
      variant={variant}
      mark={mark}
      size={size}
      area={context === "area"}
      band={context === "band" ? { from: 5, to: 20 } : undefined}
      target={context === "target" ? 24 : undefined}
    />
  );
}
