import { CodeField, jsonRules } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type item from "../content/items/code-field.ts";

const right = '{\n  "name": "Glow",\n  "about": "Quiet lamps for a desk"\n}';
const wrong = '{\n  "name": "Glow"\n  "about": "Quiet lamps for a desk"\n}';

export default function CodeFieldVariant({
  size,
  variant,
  numbers,
  wrap,
  state,
}: CombinationOf<typeof item>) {
  return (
    <CodeField
      aria-label="Settings"
      size={size}
      variant={variant}
      lineNumbers={numbers === "yes"}
      wrap={wrap === "yes"}
      minRows={4}
      defaultValue={state === "invalid" ? wrong : right}
      validate={jsonRules.validate}
      disabled={state === "disabled"}
      readOnly={state === "read-only"}
      className="w-56"
    />
  );
}
