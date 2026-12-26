"use client";

import { InlineEdit, InlineEditInput } from "glowyx-ui";

interface NewTitleProps {
  title: string;
  onDone: () => void;
  onRename: (title: string) => void;
}

/** The field for another title, in the place of the one before. */
export function NewTitle({ title, onDone, onRename }: NewTitleProps) {
  return (
    <InlineEdit
      label="title"
      value={title}
      editing
      onEditingChange={(isEditing) => !isEditing && onDone()}
      onSave={onRename}
      validate={(name) => (name.trim() ? null : "A conversation needs a title.")}
      size="sm"
    >
      <InlineEditInput autoFocus maxLength={80} />
    </InlineEdit>
  );
}
