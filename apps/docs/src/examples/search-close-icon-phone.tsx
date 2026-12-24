"use client";

import { Button, Input, SearchCloseIcon } from "glowyx-ui";
import { useRef, useState } from "react";

export default function SearchCloseIconPhone() {
  const button = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  return (
    <div className="flex h-14 w-full max-w-xs items-center gap-2 rounded-lg border border-border bg-card px-2 text-card-foreground">
      <Button
        ref={button}
        variant="ghost"
        size="icon"
        aria-label={open ? "Back to the library" : "Search the library"}
        onClick={() => setOpen(!open)}
      >
        <SearchCloseIcon to="back" on={open} size="md" />
      </Button>
      {open ? (
        <Input
          autoFocus
          aria-label="Title or author"
          placeholder="Title or author"
          onKeyDown={(event) => {
            if (event.key !== "Escape") return;
            setOpen(false);
            button.current?.focus();
          }}
        />
      ) : (
        <span className="font-medium">Library</span>
      )}
    </div>
  );
}
