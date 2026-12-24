"use client";

import { Aurora } from "glowyx-ui";

/** Aurora as it stands on the wall. */
export function LiveLight({ still }: { still: boolean }) {
  return (
    <div className="relative isolate h-full overflow-hidden">
      <Aurora paused={still} />
    </div>
  );
}
