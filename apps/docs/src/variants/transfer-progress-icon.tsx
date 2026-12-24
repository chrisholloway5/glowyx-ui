import { TransferProgressIcon } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type transferProgressIcon from "../content/items/transfer-progress-icon.ts";

export default function TransferProgressIconVariant(
  props: CombinationOf<typeof transferProgressIcon>,
) {
  return <TransferProgressIcon {...props} value={0.65} />;
}
