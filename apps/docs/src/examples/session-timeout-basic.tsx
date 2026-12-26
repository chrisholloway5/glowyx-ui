"use client";

import { Button, SessionTimeout } from "glowyx-ui";
import { useState } from "react";

/** Your server keeps the time. Here a session lasts 25 seconds. */
async function startSession() {
  await new Promise((resolve) => setTimeout(resolve, 600));
  return Date.now() + 25_000;
}

export default function SessionTimeoutBasic() {
  const [expiresAt, setExpiresAt] = useState<number | null>(null);

  return (
    <div className="flex flex-col items-center gap-3">
      {expiresAt ? (
        <Button variant="outline" onClick={() => setExpiresAt(null)}>
          Sign out
        </Button>
      ) : (
        <Button onClick={async () => setExpiresAt(await startSession())}>Sign in</Button>
      )}
      <output className="text-muted-foreground text-sm">
        {expiresAt ? "Signed in. The warning comes after five seconds." : "Signed out."}
      </output>
      <SessionTimeout
        expiresAt={expiresAt}
        warnBefore={20}
        onExtend={startSession}
        onSignIn={startSession}
        onSignOut={() => setExpiresAt(null)}
        channel="session-timeout-basic"
      />
    </div>
  );
}
