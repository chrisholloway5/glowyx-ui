"use client";

import { Button, Comment, CommentForm } from "glowyx-ui";
import { useState } from "react";

export default function CommentEdit() {
  const [text, setText] = useState("The bus leaves at 7:40 from the station.");
  const [edited, setEdited] = useState(false);
  const [editing, setEditing] = useState(false);

  async function save(next: string) {
    await new Promise((resolve) => setTimeout(resolve, 700));
    setText(next);
    setEdited(true);
    setEditing(false);
  }

  return (
    <Comment
      author={{ name: "Mia Lund" }}
      time="2026-12-22T07:12:00Z"
      edited={edited}
      actions={
        !editing && (
          <Button
            variant="ghost"
            size="sm"
            aria-label="Edit your comment"
            onClick={() => setEditing(true)}
          >
            Edit
          </Button>
        )
      }
      className="w-full max-w-lg"
    >
      {editing ? (
        <CommentForm
          label="Your comment"
          defaultValue={text}
          submitLabel="Save"
          onSubmit={save}
          onCancel={() => setEditing(false)}
          className="mt-1.5"
        />
      ) : (
        text
      )}
    </Comment>
  );
}
