"use client";

import { Button, SearchCloseIcon } from "glowyx-ui";
import { useState } from "react";

const goals = [
  { to: "cross", closed: "Search", open: "Close the search" },
  { to: "back", closed: "Search", open: "Back" },
] as const;

export default function SearchCloseIconBasic() {
  const [searching, setSearching] = useState<string | undefined>("back");
  return (
    <div className="flex gap-4">
      {goals.map(({ to, closed, open }) => {
        const on = searching === to;
        return (
          <Button
            key={to}
            variant="outline"
            size="icon-lg"
            aria-label={on ? open : closed}
            onClick={() => setSearching(on ? undefined : to)}
          >
            <SearchCloseIcon to={to} on={on} size="lg" />
          </Button>
        );
      })}
    </div>
  );
}
