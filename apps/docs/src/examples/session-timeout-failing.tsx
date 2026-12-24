"use client";

import { Button, SessionTimeout } from "glowyx-ui";
import { useRef, useState } from "react";

export default function SessionTimeoutFailing() {
  const [expiresAt, setExpiresAt] = useState<number | null>(null);
  const tries = useRef(0);

  async function extend() {
    await new Promise((resolve) => setTimeout(resolve, 800));
    tries.current += 1;
    // `fetch` doesn't throw when a server answers with an error, so check `response.ok`.
    if (tries.current % 2 === 1) throw new Error("The server didn't answer.");
    return Date.now() + 30 * 60 * 1000;
  }

  return (
    <>
      <Button variant="outline" onClick={() => setExpiresAt(Date.now() + 90_000)}>
        Go on after a long break
      </Button>
      <SessionTimeout
        expiresAt={expiresAt}
        onExtend={extend}
        labels={{ failed: "We couldn't reach the server. Try again." }}
        channel="session-timeout-failing"
      />
    </>
  );
}
