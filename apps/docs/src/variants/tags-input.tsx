import { TagsInput } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type tagsInput from "../content/items/tags-input.ts";

export default function TagsInputVariant({
  size,
  variant,
  state,
}: CombinationOf<typeof tagsInput>) {
  return (
    <TagsInput
      aria-label="Grains"
      size={size}
      variant={variant}
      defaultValue={state === "empty" ? [] : ["rye", "spelt"]}
      placeholder="Add a grain"
      validate={(tag) => (state === "invalid tag" && tag === "spelt" ? "Out of stock" : null)}
      max={state === "full" ? 2 : undefined}
      disabled={state === "disabled"}
      readOnly={state === "read-only"}
      className="w-56"
    />
  );
}
