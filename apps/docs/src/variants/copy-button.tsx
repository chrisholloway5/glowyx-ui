import { CopyButton } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type copyButton from "../content/items/copy-button.ts";

export default function CopyButtonVariant({
  content,
  state,
  ...props
}: CombinationOf<typeof copyButton>) {
  return (
    <CopyButton
      {...props}
      value="npm install glowyx-ui"
      showLabel={content === "word"}
      disabled={state === "disabled"}
    />
  );
}
