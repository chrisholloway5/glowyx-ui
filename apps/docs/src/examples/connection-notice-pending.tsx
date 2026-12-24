"use client";

import { Button, ConnectionNotice, Label, Switch } from "glowyx-ui";
import { useState } from "react";

export default function ConnectionNoticePending() {
  const [offline, setOffline] = useState(false);
  const [saved, setSaved] = useState(0);
  const [waiting, setWaiting] = useState(0);

  return (
    <div className="flex flex-col items-center gap-4">
      <Label>
        <Switch
          checked={offline}
          onCheckedChange={(checked) => {
            setOffline(checked);
            if (checked) return;
            setSaved(saved + waiting);
            setWaiting(0);
          }}
        />
        Play an outage
      </Label>
      <Button
        variant="outline"
        onClick={() => (offline ? setWaiting(waiting + 1) : setSaved(saved + 1))}
      >
        Change something
      </Button>
      <p className="text-muted-foreground text-sm tabular-nums">
        {saved} saved, {waiting} waiting
      </p>
      <ConnectionNotice
        variant="bar"
        position="bottom"
        status={offline ? "offline" : "online"}
        pendingChanges={waiting}
        graceMs={0}
      />
    </div>
  );
}
