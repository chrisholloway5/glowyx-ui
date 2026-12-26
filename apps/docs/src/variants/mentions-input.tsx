import { MentionsInput } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type item from "../content/items/mentions-input.ts";

const people = [{ id: "user:12", label: "Ada Moreau" }];

export default function MentionsInputVariant({ size, variant, state }: CombinationOf<typeof item>) {
  return (
    <MentionsInput
      aria-label="Comment"
      size={size}
      variant={variant}
      rows={2}
      triggers={[{ char: "@", items: people }]}
      placeholder="Type @ to mention somebody"
      defaultValue={state === "empty" ? undefined : "Thanks @[Ada Moreau](user:12), that helps."}
      aria-invalid={state === "invalid" || undefined}
      disabled={state === "disabled"}
      readOnly={state === "read-only"}
      className="w-60"
    />
  );
}
