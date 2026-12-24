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
    <>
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
      <ConnectionNotice connection={connection} />
    </>
  );
}
