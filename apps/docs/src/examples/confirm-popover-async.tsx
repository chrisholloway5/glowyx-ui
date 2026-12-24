"use client";

import { Button, ConfirmPopover, ConfirmPopoverContent, ConfirmPopoverTrigger } from "glowyx-ui";
import { useRef, useState } from "react";

export default function ConfirmPopoverAsync() {
  const [sent, setSent] = useState(false);
  const tries = useRef(0);

  /** Stands in for your request. It fails the first time. */
  async function remind() {
    await new Promise((done) => setTimeout(done, 1200));
    tries.current += 1;
    if (tries.current === 1) throw new Error("The mail server didn’t answer.");
    setSent(true);
  }

  return (
    <div className="flex flex-col items-center gap-3">
      <ConfirmPopover onConfirm={remind}>
        <ConfirmPopoverTrigger render={<Button variant="outline" />}>
          Send a reminder
        </ConfirmPopoverTrigger>
        <ConfirmPopoverContent
          title="Send a reminder now?"
          description="It goes to the 12 people who haven’t answered."
          action="Send"
        />
      </ConfirmPopover>
      <output className="text-muted-foreground text-sm">
        {sent ? "The reminder is on its way." : "Last sent on 2 December."}
      </output>
    </div>
  );
}
