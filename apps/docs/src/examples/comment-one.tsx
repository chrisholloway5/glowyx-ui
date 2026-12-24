"use client";

import { Badge, Button, Comment } from "glowyx-ui";
import { useState } from "react";

export default function CommentOne() {
  const [thanked, setThanked] = useState(false);
  return (
    <Comment
      author={{ name: "Ana Silva" }}
      time="2026-12-20T09:30:00Z"
      badge={<Badge variant="secondary">Host</Badge>}
      edited
      actions={
        <Button
          variant="ghost"
          size="sm"
          aria-label="Thank Ana Silva"
          aria-pressed={thanked}
          onClick={() => setThanked(!thanked)}
        >
          {thanked ? "Thanked" : "Thank"}
        </Button>
      }
      className="w-full max-w-lg"
    >
      {"The key is under the blue pot, left of the door.\nPlease close the gate: the dog is quick."}
    </Comment>
  );
}
