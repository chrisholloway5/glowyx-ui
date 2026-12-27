import { RichTextEditor, type RichTextFeature, richTextFeatures } from "glowyx-ui/rich-text-editor";
import type { CombinationOf } from "../content/item.ts";
import type item from "../content/items/rich-text-editor.ts";

const basic: RichTextFeature[] = ["bold", "italic", "link"];
const words =
  '<p>Dig out the <strong>old roots</strong>, says <a href="https://example.com">Ines</a>.</p>';
const more = "<ul><li>Spade</li><li>Seeds</li></ul>";

export default function RichTextEditorVariant({
  size,
  variant,
  features,
  state,
}: CombinationOf<typeof item>) {
  return (
    <RichTextEditor
      aria-label="Note"
      size={size}
      variant={variant}
      features={features === "full" ? richTextFeatures : basic}
      defaultValue={
        state === "empty" ? "" : features === "full" ? `<h2>Garden</h2>${words}${more}` : words
      }
      placeholder="What is to be done?"
      minHeight="4.5rem"
      aria-invalid={state === "invalid" || undefined}
      disabled={state === "disabled"}
      readOnly={state === "read-only"}
      className="w-60"
    />
  );
}
