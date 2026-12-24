"use client";

import { Button, useTimeout } from "glowyx-ui";
import { CheckIcon, SendIcon } from "lucide-react";
import { useState } from "react";

export default function UseTimeoutStart() {
  const [sent, setSent] = useState(false);
  const { start } = useTimeout(() => setSent(false), null);

  function send() {
    setSent(true);
    // A second press begins the two seconds again.
    start(2000);
  }

  return (
    <div className="flex flex-col items-center gap-2">
      <Button onClick={send} className="min-w-44">
        {sent ? <CheckIcon aria-hidden /> : <SendIcon aria-hidden />}
        <span>{sent ? "Sent" : "Send a reminder"}</span>
      </Button>
      <p role="status" className="sr-only">
        {sent && "The reminder was sent."}
      </p>
    </div>
  );
}
