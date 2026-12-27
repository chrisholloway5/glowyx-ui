import { CloudStateIcon } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type cloudStateIcon from "../content/items/cloud-state-icon.ts";

export default function CloudStateIconVariant(props: CombinationOf<typeof cloudStateIcon>) {
  return <CloudStateIcon {...props} />;
}
