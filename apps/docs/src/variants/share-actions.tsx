import { ShareActions } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type shareActions from "../content/items/share-actions.ts";

export default function ShareActionsVariant({
  layout,
  show,
  size,
}: CombinationOf<typeof shareActions>) {
  return (
    <ShareActions
      layout={layout}
      show={show}
      size={size}
      actions={["device", "copy", "email", "print"]}
      url="https://kelpworth.example/guides/tides"
      title="How to read the tide"
    />
  );
}
