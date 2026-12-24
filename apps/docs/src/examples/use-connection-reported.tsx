"use client";

import { Button, InlineMessage, Switch, useConnection } from "glowyx-ui";
import { useState } from "react";

export default function UseConnectionReported() {
  const [serverIsUp, setServerIsUp] = useState(false);
  const { status, report } = useConnection({ ping: async () => serverIsUp });
  const [saved, setSaved] = useState(0);

  /** Every request of the app goes through one function like this. */
  async function save() {
    await new Promise((done) => setTimeout(done, 300));
    // fetch only rejects when no answer came. An error page is an answer.
    report(serverIsUp);
    if (serverIsUp) setSaved((count) => count + 1);
  }

  return (
    <div className="flex w-full max-w-md flex-col items-start gap-4">
      <label className="flex items-center gap-3 text-sm">
        <Switch checked={serverIsUp} onCheckedChange={setServerIsUp} />
        The server answers
      </label>
      <div className="flex flex-wrap items-center gap-3">
        <Button onClick={save}>Save</Button>
        <InlineMessage live="polite" tone={status === "online" ? "default" : "warning"}>
          {status !== "online"
            ? "Not saved: the server can't be reached"
            : saved > 0
              ? `Versions saved: ${saved}`
              : "Nothing saved yet"}
        </InlineMessage>
      </div>
    </div>
  );
}
