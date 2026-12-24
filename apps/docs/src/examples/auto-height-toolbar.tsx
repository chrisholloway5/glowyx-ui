"use client";

import { AutoHeight, Button } from "glowyx-ui";
import { useState } from "react";

export default function AutoHeightToolbar() {
  const [chosen, setChosen] = useState(false);
  return (
    <div className="rounded-xl border border-border bg-card p-1.5 shadow-xs">
      <AutoHeight axis="both">
        <div className="flex gap-1.5">
          <Button size="sm" variant="secondary" onClick={() => setChosen(!chosen)}>
            {chosen ? "Clear" : "Select all"}
          </Button>
          {chosen && (
            <>
              <Button size="sm" variant="ghost">
                Move
              </Button>
              <Button size="sm" variant="ghost">
                Archive
              </Button>
            </>
          )}
        </div>
      </AutoHeight>
    </div>
  );
}
