import { RichTextContent, RichTextEditor } from "glowyx-ui/rich-text-editor";

export default function RichTextEditorReadOnly() {
  return (
    <RichTextEditor
      aria-label="House rules"
      readOnly
      variant="plain"
      minHeight={0}
      className="max-w-md bg-transparent"
      defaultValue="<h2>House rules</h2><p>The key hangs <strong>behind the blue pot</strong>. Please bring it back by eleven.</p><ul><li>No shoes on the good carpet</li><li>The cat has eaten, whatever she says</li></ul>"
    >
      <RichTextContent className="p-0" />
    </RichTextEditor>
  );
}
