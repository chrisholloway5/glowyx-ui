import { Badge } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type item from "../content/items/badge.ts";

export default function BadgeVariant({ variant }: CombinationOf<typeof item>) {
  return <Badge variant={variant}>In review</Badge>;
}
