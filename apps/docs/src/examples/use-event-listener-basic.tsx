"use client";

import { useEventListener } from "glowyx-ui";
import { useState } from "react";

export default function UseEventListenerBasic() {
  const [times, setTimes] = useState(0);
  useEventListener(
    "visibilitychange",
    () => {
      if (document.visibilityState === "hidden") setTimes(times + 1);
    },
    { target: "document" },
  );

  return (
    <p className="max-w-sm text-sm">
      Go to another tab and come back.{" "}
      <span className="text-muted-foreground">
        {times === 0
          ? "You haven't been away yet."
          : `You have been away ${times === 1 ? "once" : `${times} times`}.`}
      </span>
    </p>
  );
}
