import { IconSwap } from "glowyx-ui";
import { LayoutGridIcon, ListIcon } from "lucide-react";
import type { CombinationOf } from "../content/item.ts";
import type iconSwap from "../content/items/icon-swap.ts";

export default function IconSwapVariant(props: CombinationOf<typeof iconSwap>) {
  return (
    <IconSwap<"list" | "grid">
      {...props}
      icons={{ list: <ListIcon />, grid: <LayoutGridIcon /> }}
      value="grid"
    />
  );
}
