import { Card, CardContent, LinkArea, LinkOverlay } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type linkOverlay from "../content/items/link-overlay.ts";

export default function LinkOverlayVariant({
  lift,
  selectable,
}: CombinationOf<typeof linkOverlay>) {
  return (
    <LinkArea lift={lift} selectable={selectable} render={<Card />}>
      <CardContent>
        <LinkOverlay href="#oven">Baking in a small oven</LinkOverlay>
        <p className="text-muted-foreground text-sm">4 minutes</p>
      </CardContent>
    </LinkArea>
  );
}
