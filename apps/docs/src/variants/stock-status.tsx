import { StockStatus } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type stockStatus from "../content/items/stock-status.ts";

export default function StockStatusVariant({
  variant,
  size,
  status,
}: CombinationOf<typeof stockStatus>) {
  return <StockStatus variant={variant} size={size} status={status} />;
}
