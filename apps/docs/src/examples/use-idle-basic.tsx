"use client";

import { useElapsed, useIdle } from "glowyx-ui";
import { useState } from "react";

export default function UseIdleBasic() {
  const [since, setSince] = useState<number | null>(null);
  const idle = useIdle(5000, { onIdle: setSince });
  const away = useElapsed(idle ? since : null);

  return (
    <div className="flex flex-col items-center gap-2 text-center">
      <p className="flex items-center gap-2.5 font-medium">
        <span
          aria-hidden="true"
          className={
            idle
              ? "size-3 rounded-full border-2 border-muted-foreground"
              : "size-3 rounded-full bg-success shadow-[0_0_8px_var(--success)] forced-colors:bg-[Highlight]"
          }
        />
        <span className="tabular-nums">
          {idle ? `Away for ${Math.floor((away ?? 0) / 1000)} seconds` : "Here"}
        </span>
      </p>
      <p className="text-muted-foreground text-sm">Touch nothing for five seconds.</p>
    </div>
  );
}
