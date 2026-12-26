import { ShareActions, ShareMenu } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type shareActions from "../content/items/share-actions.ts";

export default function ShareActionsVariant({
  layout,
  show,
  size,
}: CombinationOf<typeof shareActions>) {
  const props = {
    ...{ show, size, title: "How to read the tide" },
    ...{ url: "https://kelpworth.example/guides/tides" },
    actions: ["device", "copy", "email", "print"] as const,
  };
  return layout === "menu" ? <ShareMenu {...props} /> : <ShareActions {...props} layout={layout} />;
}
