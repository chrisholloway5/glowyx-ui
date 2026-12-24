"use client";

import { Field, FieldDescription, FieldLabel } from "glowyx-ui";
import { RichTextEditor } from "glowyx-ui/rich-text-editor";

/** Stands in for your server: it takes a moment, and gives the picture back as an address. */
async function upload(file: File) {
  await new Promise((resolve) => setTimeout(resolve, 1500));
  if (file.size > 5_000_000) throw new Error("It is larger than 5 MB.");
  return { src: URL.createObjectURL(file), alt: file.name.replace(/\.\w+$/, "") };
}

export default function RichTextEditorImages() {
  return (
    <Field className="w-full max-w-md">
      <FieldLabel>Garden diary</FieldLabel>
      <RichTextEditor
        defaultValue="<p>The roses are out. Here is the one by the gate:</p>"
        onImagePaste={upload}
      />
      <FieldDescription>Paste a photo or a screenshot, or drop one on the text.</FieldDescription>
    </Field>
  );
}
