"use client";

import { Button, Popover, PopoverContent, useTextSelection } from "glowyx-ui";
import { useRef, useState } from "react";

export default function UseTextSelectionBasic() {
  const words = useRef<HTMLDivElement>(null);
  const [quoted, setQuoted] = useState<string[]>([]);
  const selection = useTextSelection(words);

  return (
    <div className="w-full max-w-lg">
      <div
        ref={words}
        className="rounded-lg border border-border p-4 text-pretty"
        // Without this, some browsers clear the selection before the click on the button arrives.
        onPointerDown={(event) => {
          if (event.target instanceof HTMLButtonElement) event.preventDefault();
        }}
      >
        <p>
          The garden is the best place to learn patience. Sow a row of beans in the spring and you
          will have time to think about nothing but water and weeds for the rest of the summer.
        </p>
        {selection && (
          <Popover open>
            <PopoverContent anchor={selection.anchor} side="top" size="sm" padding="none">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setQuoted([...quoted, selection.text]);
                  selection.clear();
                }}
              >
                Quote
              </Button>
            </PopoverContent>
          </Popover>
        )}
      </div>
      {quoted.length > 0 && (
        <ul className="mt-4 flex flex-col gap-2">
          {quoted.map((quote, index) => (
            <li key={index} className="border-l-2 border-primary ps-3 text-muted-foreground">
              {quote}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
