"use client";

import { Button, Spinner } from "glowyx-ui";
import { useEffect, useState } from "react";

export default function SpinnerDelayed() {
  const [wait, setWait] = useState(0);

  useEffect(() => {
    if (wait === 0) return;
    const timer = setTimeout(() => setWait(0), wait);
    return () => clearTimeout(timer);
  }, [wait]);

  return (
    <div className="flex w-full max-w-sm flex-col gap-4">
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" size="sm" onClick={() => setWait(200)}>
          Quick search
        </Button>
        <Button variant="outline" size="sm" onClick={() => setWait(3000)}>
          Slow search
        </Button>
      </div>
      <div className="grid h-24 place-items-center rounded-lg border border-border text-sm">
        {wait > 0 ? (
          // The quick one is over before anybody sees it.
          <Spinner key={wait} size="md" delay={300} label="Searching" />
        ) : (
          "14 recipes"
        )}
      </div>
    </div>
  );
}
