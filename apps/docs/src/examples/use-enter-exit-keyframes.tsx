"use client";

import { Badge, Label, Switch, useEnterExit } from "glowyx-ui";
import { useRef, useState } from "react";

const keyframes = `
@keyframes badge-in { from { opacity: 0; scale: 0.5 } 60% { opacity: 1; scale: 1.12 } }
@keyframes badge-out { to { opacity: 0; scale: 0.5 } }
`;

export default function UseEnterExitKeyframes() {
  const [on, setOn] = useState(true);
  const badge = useRef<HTMLDivElement>(null);
  const { mounted, motionProps } = useEnterExit(on, badge);

  return (
    <div className="flex min-h-16 w-full max-w-sm flex-wrap items-center gap-4">
      {/* In an app these two stand in your style sheet. */}
      <style>{keyframes}</style>
      <Label>
        <Switch checked={on} onCheckedChange={setOn} /> Show who is new
      </Label>
      {mounted && (
        <div
          ref={badge}
          {...motionProps}
          className="data-closed:animate-[badge-out_200ms_ease-in] data-open:animate-[badge-in_350ms_ease-out] motion-reduce:animate-none"
        >
          <Badge>New here</Badge>
        </div>
      )}
    </div>
  );
}
