// Editors for rich-text-editor.spec.ts.
import {
  Button,
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
  Field,
  FieldLabel,
} from "glowyx-ui";
import {
  RichTextContent,
  RichTextEditor,
  type RichTextEditorProps,
  useRichText,
} from "glowyx-ui/rich-text-editor";
import { useState } from "react";

function Bold() {
  const { isActive, run } = useRichText();
  return (
    <button type="button" aria-pressed={isActive("bold")} onClick={() => run("bold")}>
      Bold
    </button>
  );
}

function Editor(props: RichTextEditorProps) {
  const [value, setValue] = useState(String(props.defaultValue ?? ""));
  return (
    <main style={{ width: 360, padding: 20 }}>
      <input aria-label="Before" />
      <Field>
        <FieldLabel>Article</FieldLabel>
        <RichTextEditor {...props} value={value} onValueChange={setValue}>
          <Bold />
          <RichTextContent />
        </RichTextEditor>
      </Field>
      <input aria-label="After" />
      <output>{value}</output>
    </main>
  );
}

export const Empty = () => <Editor placeholder="Write the article" />;
export const Words = () => <Editor defaultValue="<p>Dig out the roots</p>" />;
export const List = () => <Editor defaultValue="<ul><li>Spade</li><li>Seeds</li></ul><p>End</p>" />;
export const Code = () => <Editor defaultValue="<pre><code>  dig();</code></pre><p>End</p>" />;
export const Objects = () => <Editor defaultValue="<p>One</p><hr><p>Two</p>" />;
export const Fixed = () => (
  <Editor defaultValue={'<p>See <a href="https://example.com/">it</a></p>'} readOnly />
);
export const Pictures = () => (
  <Editor
    onImagePaste={async () => ({
      src: "data:image/gif;base64,R0lGODlhAQABAAAAACw=",
      alt: "A rose",
    })}
  />
);

export const InDialog = () => (
  <Dialog>
    <DialogTrigger render={<Button />}>Open</DialogTrigger>
    <DialogContent>
      <DialogTitle>Note</DialogTitle>
      <RichTextEditor aria-label="Article" defaultValue="<ul><li>Spade</li></ul>" />
    </DialogContent>
  </Dialog>
);
