"use client";

import { Field, FieldLabel, IconButton, ResizableTextarea } from "glowyx-ui";
import { BoldIcon, ItalicIcon, LinkIcon } from "lucide-react";
import { useRef } from "react";

const marks = [
  { label: "Bold", icon: BoldIcon, before: "**", after: "**" },
  { label: "Italic", icon: ItalicIcon, before: "_", after: "_" },
  { label: "Link", icon: LinkIcon, before: "[", after: "](https://)" },
];

export default function ResizableTextareaToolbar() {
  const box = useRef<HTMLTextAreaElement>(null);

  function mark(before: string, after: string) {
    const text = box.current;
    if (!text) return;
    const { selectionStart, selectionEnd, value } = text;
    text.focus();
    text.setRangeText(before + value.slice(selectionStart, selectionEnd) + after);
    text.setSelectionRange(selectionStart + before.length, selectionEnd + before.length);
  }

  return (
    <Field className="w-full max-w-md">
      <FieldLabel>Release notes</FieldLabel>
      <ResizableTextarea
        ref={box}
        defaultRows={5}
        defaultValue="Lists load faster, and the search finds words with accents."
        toolbar={marks.map(({ label, icon: Icon, before, after }) => (
          <IconButton key={label} size="sm" label={label} onClick={() => mark(before, after)}>
            <Icon />
          </IconButton>
        ))}
      />
    </Field>
  );
}
