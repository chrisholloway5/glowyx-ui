import { Button } from "glowyx-ui";
import { Search } from "lucide-react";
import type { CombinationOf } from "../content/item.ts";
import type button from "../content/items/button.ts";

export default function ButtonVariant({ variant, size, state }: CombinationOf<typeof button>) {
  const icon = size.startsWith("icon");
  return (
    <Button
      variant={variant}
      size={size}
      disabled={state === "disabled"}
      loading={state === "loading"}
      aria-label={icon ? "Search" : undefined}
    >
      {icon ? <Search /> : "Search"}
    </Button>
  );
}
