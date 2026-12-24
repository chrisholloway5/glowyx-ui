"use client";

import { ConnectionNotice, Label, Switch, useConnection } from "glowyx-ui";
import { useCallback, useRef } from "react";

export default function ConnectionNoticeBasic() {
  // In your app <ConnectionNotice ping="/api/health" /> is all. Here a switch plays the outage.
  const works = useRef(true);
  const ping = useCallback(async () => {
    await new Promise((done) => setTimeout(done, 500));
    return works.current;
  }, []);
  const connection = useConnection({ ping });

  return (
    // Stands for a page: contain-layout keeps the notice in here instead of in the window.
    <div className="flex h-64 w-full flex-col items-center justify-center gap-2 overflow-hidden rounded-lg border border-border contain-layout">
      <Label>
        <Switch
          defaultChecked
          onCheckedChange={(checked) => {
            works.current = checked;
            if (checked) connection.check();
            else connection.report(false);
          }}
        />
        The server answers
      </Label>
      <p className="text-center text-muted-foreground text-sm">
        Switch it off: the notice comes after two seconds.
      </p>
      <ConnectionNotice connection={connection} />
    </div>
  );
}
