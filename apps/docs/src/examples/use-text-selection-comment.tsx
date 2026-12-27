"use client";

import {
  Button,
  Popover,
  PopoverContent,
  PopoverTitle,
  useTextSelection,
} from "glowyx-ui";
import { useRef, useState } from "react";

export default function UseTextSelectionComment() {
  const words = useRef<HTMLDivElement>(null);
  const [comments, setComments] = useState<{ text: string; note: string }[]>([]);
  const selection = useTextSelection(words);

  const keep = (note: string) => {
    if (!selection) return;
    setComments([...comments, { text: selection.text, note }]);
    selection.clear();
  };

  return (
    <div className="w-full max-w-lg">
      <div
        ref={words}
        className="rounded-lg border border-border p-4 text-pretty"
        onPointerDown={(event) => {
          if (event.target instanceof HTMLButtonElement) event.preventDefault();
        }}
      >
        <p>
          Read the letter twice before you answer it. The first reading is for what it says, and the
          second is for what it leaves out.
        </p>
        {selection && (
          <Popover open>
            <PopoverContent anchor={selection.anchor} side="top" size="sm">
              <PopoverTitle>What would you do with this?</PopoverTitle>
              <div className="flex gap-2">
                <Button size="sm" onClick={() => keep("Quoted")}>
                  Quote
                </Button>
                <Button size="sm" variant="outline" onClick={() => keep("Commented")}>
                  Comment
                </Button>
              </div>
            </PopoverContent>
          </Popover>
        )}
      </div>
      {/* The same actions somewhere fixed, so that nobody needs the floating bar. */}
      <div className="mt-3 flex gap-2">
        <Button size="sm" variant="outline" disabled={!selection} onClick={() => keep("Quoted")}>
          Quote the selection
        </Button>
        <Button size="sm" variant="outline" disabled={!selection} onClick={() => keep("Commented")}>
          Comment on the selection
        </Button>
      </div>
      {comments.length > 0 && (
        <ul className="mt-4 flex flex-col gap-2">
          {comments.map(({ text, note }, index) => (
            <li key={index} className="border-l-2 border-primary ps-3">
              <span className="text-muted-foreground text-sm">{note}</span>
              <p className="text-sm">{text}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
