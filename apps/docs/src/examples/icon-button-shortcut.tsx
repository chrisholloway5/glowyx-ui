"use client";

import { IconButton, matchesHotkey } from "glowyx-ui";
import { Search } from "lucide-react";
import { useEffect, useRef } from "react";

const keys = "mod+shift+f";

export default function IconButtonShortcut() {
  const field = useRef<HTMLInputElement>(null);

  // The button only shows the keys. This listens for them.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!matchesHotkey(event, keys)) return;
      event.preventDefault();
      field.current?.focus();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <div className="flex w-full max-w-xs items-center gap-2">
      <input
        ref={field}
        type="search"
        aria-label="Search the orders"
        placeholder="Name or number"
        className="h-10 w-full min-w-0 rounded-md border border-input bg-background px-3 text-base outline-ring focus-visible:outline-2 sm:text-sm"
      />
      <IconButton
        label="Search"
        variant="outline"
        shortcut={keys}
        onClick={() => field.current?.focus()}
      >
        <Search />
      </IconButton>
    </div>
  );
}
