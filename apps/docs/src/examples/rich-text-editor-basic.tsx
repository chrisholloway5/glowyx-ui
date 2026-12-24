"use client";

import { Button, Field, FieldLabel, IconToggle } from "glowyx-ui";
import {
  type RichTextCommand,
  RichTextContent,
  RichTextEditor,
  useRichText,
} from "glowyx-ui/rich-text-editor";
import { BoldIcon, ItalicIcon, ListIcon, StrikethroughIcon } from "lucide-react";
import { useState } from "react";

const formats = [
  { command: "bold", label: "Bold", icon: BoldIcon, shortcut: "mod+b" },
  { command: "italic", label: "Italic", icon: ItalicIcon, shortcut: "mod+i" },
  { command: "strike", label: "Strikethrough", icon: StrikethroughIcon },
  { command: "bullets", label: "Bulleted list", icon: ListIcon },
] satisfies { command: RichTextCommand; label: string; icon: unknown; shortcut?: string }[];

function Formats() {
  const { isActive, run, disabled } = useRichText();
  return formats.map(({ command, label, icon: Icon, shortcut }) => (
    <IconToggle
      key={command}
      size="sm"
      shape="square"
      label={label}
      shortcut={shortcut}
      disabled={disabled}
      pressed={isActive(command) === true}
      onPressedChange={() => run(command)}
    >
      <Icon />
    </IconToggle>
  ));
}

export default function RichTextEditorBasic() {
  const [comment, setComment] = useState("");
  return (
    <Field className="w-full max-w-md">
      <FieldLabel>Comment</FieldLabel>
      <RichTextEditor
        value={comment}
        onValueChange={setComment}
        features={["bold", "italic", "strike", "bullets"]}
        placeholder="What did you think of the walk?"
      >
        <RichTextContent />
        <div className="flex items-center gap-1 p-1.5 pt-0">
          <Formats />
          <Button
            size="sm"
            className="ms-auto"
            disabled={comment === ""}
            onClick={() => setComment("")}
          >
            Post
          </Button>
        </div>
      </RichTextEditor>
    </Field>
  );
}
