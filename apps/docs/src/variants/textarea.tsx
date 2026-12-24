import { Textarea } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type item from "../content/items/textarea.ts";

export default function TextareaVariant({ state }: CombinationOf<typeof item>) {
  return (
    <Textarea
      aria-label="Note"
      defaultValue="Leave it with the neighbour."
      aria-invalid={state === "invalid"}
      disabled={state === "disabled"}
      className="w-64"
    />
  );
}
