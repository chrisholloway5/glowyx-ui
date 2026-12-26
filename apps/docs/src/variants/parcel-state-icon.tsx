import { ParcelStateIcon } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type parcelStateIcon from "../content/items/parcel-state-icon.ts";

export default function ParcelStateIconVariant(props: CombinationOf<typeof parcelStateIcon>) {
  return <ParcelStateIcon {...props} />;
}
