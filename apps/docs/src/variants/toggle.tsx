import { Toggle } from "glowyx-ui";
import { Bold } from "lucide-react";
import type { CombinationOf } from "../content/item.ts";
import type item from "../content/items/toggle.ts";

export default function ToggleVariant({
  variant,
  size,
  pressed,
  state,
}: CombinationOf<typeof item>) {
  const icon = size.startsWith("icon");
  return (
    <Toggle
      variant={variant}
      size={size}
      defaultPressed={pressed === "on"}
      disabled={state === "disabled"}
      aria-label={icon ? "Bold" : undefined}
    >
      {icon ? <Bold aria-hidden="true" /> : "Bold"}
    </Toggle>
  );
}
