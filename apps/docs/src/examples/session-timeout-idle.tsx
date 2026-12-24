"use client";

import { Field, FieldLabel, SessionTimeout, Switch, Textarea } from "glowyx-ui";
import { useState } from "react";

export default function SessionTimeoutIdle() {
  const [shared, setShared] = useState(false);

  return (
    <div className="flex w-full max-w-sm flex-col gap-5">
      <Field>
        <FieldLabel>
          <Switch checked={shared} onCheckedChange={setShared} />
          This is a shared computer
        </FieldLabel>
      </Field>
      <Field>
        <FieldLabel>Notes for the next shift</FieldLabel>
        <Textarea rows={3} />
      </Field>
      <p className="text-muted-foreground text-sm">
        {shared
          ? "Leave the page alone for ten seconds, and it asks."
          : "Turn it on to be signed out when nobody is here."}
      </p>
      {/* Half a minute, to see it here. Ten or fifteen are usual. */}
      {shared && (
        <SessionTimeout
          idle={0.5}
          warnBefore={20}
          title="Is somebody here?"
          onSignOut={() => setShared(false)}
          channel="session-timeout-idle"
        />
      )}
    </div>
  );
}
