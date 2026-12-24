"use client";

import { Button, PageDots } from "glowyx-ui";
import { useState } from "react";

const count = 20;

export default function PageDotsMany() {
  const [at, setAt] = useState(4);
  return (
    <div className="flex flex-col items-center gap-4">
      <p aria-live="polite" className="font-medium tabular-nums">
        Sheet {at + 1}
      </p>
      <PageDots label="Sheets" count={count} value={at} onValueChange={setAt} />
      <div className="flex gap-2">
        <Button variant="outline" size="sm" onClick={() => setAt(Math.max(0, at - 1))}>
          Back
        </Button>
        <Button variant="outline" size="sm" onClick={() => setAt(Math.min(count - 1, at + 1))}>
          Next
        </Button>
      </div>
    </div>
  );
}
