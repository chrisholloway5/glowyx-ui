"use client";

import { Button, confirm, DialogHost } from "glowyx-ui";
import { useRef, useState } from "react";

export default function ConfirmAsync() {
  const [sent, setSent] = useState(false);
  const tries = useRef(0);

  /** Stands in for your request. It fails the first time. */
  function send(signal: AbortSignal) {
    tries.current += 1;
    const works = tries.current > 1;
    return new Promise<void>((resolve, reject) => {
      setTimeout(
        () => (works ? resolve() : reject(new Error("The mail server didn't answer."))),
        1500,
      );
      signal.addEventListener("abort", () => reject(signal.reason));
    });
  }

  async function ask() {
    const done = await confirm({
      title: "Send the newsletter?",
      description: "It goes to 1,240 readers.",
      action: "Send",
      abortable: true,
      onConfirm: ({ signal }) => send(signal),
    });
    setSent(done);
    tries.current = 0;
  }

  return (
    <div className="flex flex-col items-center gap-3">
      <Button onClick={ask}>Send newsletter</Button>
      <output className="text-muted-foreground text-sm">
        {sent ? "On its way to your readers." : "Not sent yet."}
      </output>
      <DialogHost />
    </div>
  );
}
