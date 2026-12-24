import { ExpandingButton } from "glowyx-ui";
import { PenLine } from "lucide-react";
import type { CombinationOf } from "../content/item.ts";
import type expandingButton from "../content/items/expanding-button.ts";

export default function ExpandingButtonVariant({
  variant,
  size,
  side,
  state,
}: CombinationOf<typeof expandingButton>) {
  return (
    <ExpandingButton
      icon={<PenLine />}
      label="Write"
      variant={variant}
      size={size}
      side={side}
      expanded={state === "open"}
      loading={state === "loading"}
      disabled={state === "disabled"}
    />
  );
}
