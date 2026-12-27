"use client";

import { AnimatedSendIcon, Button, Field, FieldLabel, Textarea } from "glowyx-ui";
import { type SubmitEvent, useState } from "react";

export default function AnimatedTransfersSend() {
  const [text, setText] = useState("The boat leaves at nine. Bring a coat!");
  const [sent, setSent] = useState(0);

  function send(event: SubmitEvent) {
    event.preventDefault();
    if (!text.trim()) return;
    setText("");
    setSent(sent + 1);
  }

  return (
    <form onSubmit={send} className="flex w-full max-w-sm flex-col gap-3">
      <Field>
        <FieldLabel>Message to Ines</FieldLabel>
        <Textarea value={text} onChange={(event) => setText(event.target.value)} rows={3} />
      </Field>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p role="status" className="text-muted-foreground text-sm">
          {sent > 0 && !text ? "Sent" : ""}
        </p>
        <Button type="submit">
          Send
          {/* It flies when the button is hovered, and once more for each message, also by the keyboard. */}
          <AnimatedSendIcon playKey={sent} />
        </Button>
      </div>
    </form>
  );
}
