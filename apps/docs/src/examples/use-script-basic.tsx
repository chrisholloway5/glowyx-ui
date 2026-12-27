"use client";

import { Button, Skeleton, useScript } from "glowyx-ui";
import { useState } from "react";

// A script in the page's own code, so that nothing has to be fetched here. Yours is an address.
const calendar = `data:text/javascript,window.bookingCalendar = { ready: true };`;

export default function UseScriptBasic() {
  const [src, setSrc] = useState<string | null>(null);
  const status = useScript(src, { isReady: () => "bookingCalendar" in window });

  return (
    <div className="w-full max-w-sm">
      {src === null ? (
        <Button onClick={() => setSrc(calendar)}>Load the booking calendar</Button>
      ) : (
        // Room for the widget, so that nothing jumps when it arrives.
        <div className="min-h-64 rounded-xl bg-muted p-4" aria-busy={status === "loading"}>
          {status === "ready" ? (
            <p role="status">The calendar is ready to book from.</p>
          ) : status === "error" ? (
            <p role="status">The calendar didn’t load.</p>
          ) : (
            <Skeleton className="h-56 w-full" />
          )}
        </div>
      )}
    </div>
  );
}
