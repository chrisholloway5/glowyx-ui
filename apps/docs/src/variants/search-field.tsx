import { SearchField } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type searchField from "../content/items/search-field.ts";

export default function SearchFieldVariant({
  size,
  variant,
  end,
  state,
}: CombinationOf<typeof searchField>) {
  return (
    <SearchField
      aria-label="Search orders"
      placeholder="Search"
      size={size}
      variant={variant}
      defaultValue={state === "filled" ? "Blue mug" : ""}
      loading={state === "loading"}
      disabled={state === "disabled"}
      aria-invalid={state === "invalid" || undefined}
      shortcut={end === "shortcut" ? "/" : undefined}
      className="w-48"
    />
  );
}
