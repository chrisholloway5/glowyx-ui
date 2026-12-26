import { Code } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type inlineCode from "../content/items/inline-code.ts";

export default function InlineCodeVariant({ variant, tone }: CombinationOf<typeof inlineCode>) {
  return (
    <p>
      Set{" "}
      <Code variant={variant} tone={tone}>
        max_age
      </Code>{" "}
      first.
    </p>
  );
}
