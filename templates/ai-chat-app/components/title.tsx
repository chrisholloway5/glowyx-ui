"use client";

import { InlineEdit, InlineEditInput } from "glowyx-ui";

interface TitleProps {
  title: string;
  isNaming: boolean;
  onNaming: (isNaming: boolean) => void;
  onRename: (title: string) => void;
}

/** The title of a conversation, and the field for another one. */
export function Title({ title, isNaming, onNaming, onRename }: TitleProps) {
  if (!isNaming) return title;
  return (
    <InlineEdit
      label="title"
      value={title}
      editing
      onEditingChange={onNaming}
      onSave={onRename}
      validate={(name) => (name.trim() ? null : "A conversation needs a title.")}
      size="sm"
    >
      <InlineEditInput autoFocus maxLength={80} />
    </InlineEdit>
  );
}
