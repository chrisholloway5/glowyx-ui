import { IconTile } from "glowyx-ui";
import { Rocket } from "lucide-react";
import type { CombinationOf } from "../content/item.ts";
import type iconTile from "../content/items/icon-tile.ts";

export default function IconTileVariant(props: CombinationOf<typeof iconTile>) {
  return (
    <IconTile {...props}>
      <Rocket />
    </IconTile>
  );
}
