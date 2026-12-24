"use client";

import { Button, MotionScopeContext, useMotionScope } from "glowyx-ui";
import { type ReactNode, useMemo, useState } from "react";

/** Around the page, or the part of it that one button stops. */
function PageMotion({ children }: { children: ReactNode }) {
  const [paused, setPaused] = useState(false);
  const scope = useMemo(() => ({ paused, setPaused }), [paused]);
  return <MotionScopeContext.Provider value={scope}>{children}</MotionScopeContext.Provider>;
}

function PauseButton() {
  const scope = useMotionScope();
  if (!scope) return null;
  return (
    <Button
      variant="outline"
      size="sm"
      className="motion-reduce:hidden"
      onClick={() => scope.setPaused(!scope.paused)}
    >
      {scope.paused ? "Resume motion" : "Pause motion"}
    </Button>
  );
}

function OnAir({ station, programme }: { station: string; programme: string }) {
  const paused = useMotionScope()?.paused === true;
  return (
    <li className="flex items-center gap-3 rounded-lg border border-border bg-card p-4">
      <span
        aria-hidden="true"
        className="size-2.5 shrink-0 animate-pulse rounded-full bg-primary motion-reduce:animate-none forced-colors:bg-[Highlight]"
        style={{ animationPlayState: paused ? "paused" : "running" }}
      />
      <span className="min-w-0">
        <span className="block font-medium text-sm">{station}</span>
        <span className="block text-muted-foreground text-sm">{programme}</span>
      </span>
    </li>
  );
}

export default function UseMotionScopeBasic() {
  return (
    <PageMotion>
      <div className="flex w-full max-w-sm flex-col items-start gap-4">
        <PauseButton />
        <ul className="flex w-full flex-col gap-2">
          <OnAir station="Harbour Radio" programme="The shipping forecast, until 18:15" />
          <OnAir station="Hill Radio" programme="Records from the attic, until 19:00" />
        </ul>
      </div>
    </PageMotion>
  );
}
