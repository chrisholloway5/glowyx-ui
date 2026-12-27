"use client";

import { Button, Skeleton, useScript } from "glowyx-ui";
import { useState } from "react";

// A script in the page's own code, so that nothing has to be fetched here. Yours is an address.
const calendar = `data:text/javascript,window.bookingCalendar = { ready: true };`;

const words = {
  idle: "",
  loading: "Loading the calendar…",
  ready: "The calendar is ready to book from.",
  error: "The calendar didn’t load. Call us to book.",
};

export default function UseScriptBasic() {
  const [src, setSrc] = useState<string | null>(null);
  const status = useScript(src, { isReady: () => "bookingCalendar" in window });

  return (
    <div className="flex w-full max-w-sm flex-col items-start gap-3">
      <Button disabled={src !== null} focusableWhenDisabled onClick={() => setSrc(calendar)}>
        Show the booking calendar
      </Button>
      {/* Room for the widget, so that nothing jumps when it arrives. */}
      <div
        className="min-h-40 w-full rounded-xl bg-muted p-4 forced-colors:border"
        aria-busy={status === "loading"}
      >
        <p role="status" className="text-sm">
          {words[status]}
        </p>
        {status === "loading" && <Skeleton className="mt-3 h-24 w-full" />}
      </div>
    </div>
  );
}
