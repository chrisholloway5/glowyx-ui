"use client";

import { Button, useFullscreen } from "glowyx-ui";
import { Maximize2Icon, Minimize2Icon } from "lucide-react";
import { useRef } from "react";

export default function UseFullscreenBasic() {
  const step = useRef<HTMLDivElement>(null);
  const { supported, active, toggle } = useFullscreen(step);

  return (
    <div
      ref={step}
      className="flex w-full max-w-md flex-col items-start justify-center gap-4 rounded-xl border border-border bg-card p-6 text-card-foreground"
    >
      <p className="text-muted-foreground text-sm">Step 3 of 8</p>
      <p
        className={active ? "max-w-3xl font-medium text-5xl leading-tight" : "font-medium text-xl"}
      >
        Fold the dough three times, then let it rest for 20 minutes.
      </p>
      {supported && (
        <Button variant="outline" size="sm" onClick={toggle}>
          {active ? <Minimize2Icon /> : <Maximize2Icon />}
          {active ? "Back to the recipe" : "Full screen"}
        </Button>
      )}
    </div>
  );
}
