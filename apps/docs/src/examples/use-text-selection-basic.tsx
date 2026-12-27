"use client";

import { Button, Popover, PopoverContent, useTextSelection } from "glowyx-ui";
import { useRef, useState } from "react";

export default function UseTextSelectionBasic() {
  const words = useRef<HTMLDivElement>(null);
  const [quote, setQuote] = useState("");
  const selection = useTextSelection(words);

  return (
    <div className="w-full max-w-lg">
      <div ref={words} className="text-pretty">
        <p>
          The garden is the best place to learn patience. Sow a row of beans in spring, and you will
          think of nothing but water and weeds for the rest of the summer.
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
            padding="none"
            // Not while the words have scrolled out of view.
            className="in-data-anchor-hidden:invisible"
            initialFocus={false}
            aria-label="Selected text"
          >
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setQuote(selection.text);
                selection.clear();
              }}
            >
              Quote
            </Button>
          </PopoverContent>
        </Popover>
      )}
      <p role="status" className="mt-4 whitespace-pre-line text-muted-foreground text-sm">
        {quote ? `Quoted: ${quote}` : "Select some words to quote them."}
      </p>
    </div>
  );
}
