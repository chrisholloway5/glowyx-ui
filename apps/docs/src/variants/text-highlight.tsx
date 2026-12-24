import { TextHighlight } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type textHighlight from "../content/items/text-highlight.ts";

export default function TextHighlightVariant({
  variant,
  tone,
}: CombinationOf<typeof textHighlight>) {
  return (
    <p>
      Gates close{" "}
      <TextHighlight trigger="none" variant={variant} tone={tone}>
        before dusk
      </TextHighlight>
    </p>
  );
}
