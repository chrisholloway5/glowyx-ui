"use client";

import { Button, Popover, PopoverContent, useTextSelection } from "glowyx-ui";
import { useRef, useState } from "react";

const actions = ["Quote", "Comment"];

export default function UseTextSelectionComment() {
  const words = useRef<HTMLDivElement>(null);
  const [kept, setKept] = useState<{ id: number; action: string; text: string }[]>([]);
  const selection = useTextSelection(words, { minLength: 3 });

  const buttons = actions.map((action) => (
    <Button
      key={action}
      size="sm"
      variant="outline"
      disabled={!selection}
      // The words go with the press, and the focus stays on the button.
      focusableWhenDisabled
      onClick={() => {
        if (!selection) return;
        setKept([...kept, { id: kept.length, action, text: selection.text }]);
        selection.clear();
      }}
    >
      {action}
    </Button>
  ));

  return (
    <div className="flex w-full max-w-lg flex-col gap-4">
      <div ref={words} className="text-pretty">
        <p>
          Read the letter twice before you answer it. The first reading is for what it says, and the
          second is for what it leaves out.
        </p>
      </div>
      {selection && (
        <Popover
          open
          onOpenChange={(_, { reason }) => {
            if (reason === "escape-key") selection.clear();
          }}
        >
          <PopoverContent
            anchor={selection.anchor}
            side="bottom"
            // Clear of the handles that a phone puts below the words.
            sideOffset={12}
            size="auto"
            className="in-data-anchor-hidden:invisible"
            initialFocus={false}
            aria-label="Selected text"
          >
            <div className="flex gap-2">{buttons}</div>
          </PopoverContent>
        </Popover>
      )}
      {/* Always there, for people who don't use a mouse. */}
      <div className="flex gap-2">{buttons}</div>
      <ul aria-label="Kept" className="flex flex-col gap-2 text-sm">
        {kept.map(({ id, action, text }) => (
          <li key={id} className="border-primary border-s-2 ps-3">
            <span className="text-muted-foreground">{action}: </span>
            {text}
          </li>
        ))}
      </ul>
    </div>
  );
}
