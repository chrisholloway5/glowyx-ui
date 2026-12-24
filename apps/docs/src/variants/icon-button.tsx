import { IconButton } from "glowyx-ui";
import { Bell } from "lucide-react";
import type { CombinationOf } from "../content/item.ts";
import type iconButton from "../content/items/icon-button.ts";

const badges = { count: 3, dot: true } as const;

export default function IconButtonVariant({ state, ...props }: CombinationOf<typeof iconButton>) {
  return (
    <IconButton
      {...props}
      label="Messages"
      badge={state === "count" || state === "dot" ? badges[state] : undefined}
      loading={state === "loading"}
      disabled={state === "disabled"}
    >
      <Bell />
    </IconButton>
  );
}
