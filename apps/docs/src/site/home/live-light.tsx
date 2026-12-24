"use client";

import { Aurora } from "glowyx-ui";

/** Aurora as it stands on the wall. */
export function LiveLight({ still }: { still: boolean }) {
  return (
    <div className="relative isolate h-full overflow-hidden">
      {/* Less blurred than on a whole section, which is ten times as wide. */}
      <Aurora paused={still} blur={24} />
    </div>
  );
}
