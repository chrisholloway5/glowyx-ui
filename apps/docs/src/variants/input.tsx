import { Input } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type item from "../content/items/input.ts";

export default function InputVariant({ size, state }: CombinationOf<typeof item>) {
  return (
    <Input
      aria-label="City"
      defaultValue="Porto"
      size={size}
      aria-invalid={state === "invalid"}
      disabled={state === "disabled"}
      className="w-56"
    />
  );
}
