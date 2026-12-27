"use client";

import { Button, Checkbox, Label, useStateMachine } from "glowyx-ui";
import { useId, useState } from "react";

const buttons = { idle: "Send", sending: "Sending…", sent: "Send another", failed: "Try again" };
const messages = {
  idle: "Nothing sent yet.",
  sending: "On its way.",
  sent: "It has arrived.",
  failed: "It didn't go through.",
};

export default function UseStateMachineBasic() {
  const id = useId();
  const [fails, setFails] = useState(false);
  const { state, send, can } = useStateMachine({
    initial: "idle",
    states: {
      idle: { on: { SEND: "sending" } },
      sending: {
        on: { DONE: "sent", FAIL: "failed" },
        // In place of a request: nothing leaves the page.
        enter: (entry) => {
          const timer = setTimeout(() => entry.send(fails ? "FAIL" : "DONE"), 1200);
          return () => clearTimeout(timer);
        },
      },
      sent: { on: { SEND: "sending" } },
      failed: { on: { SEND: "sending" } },
    },
  });

  return (
    <div className="flex w-full max-w-xs flex-col items-start gap-4">
      <div className="flex items-center gap-2">
        <Checkbox id={id} checked={fails} onCheckedChange={setFails} />
        <Label htmlFor={id}>Let it fail</Label>
      </div>
      <Button disabled={!can("SEND")} focusableWhenDisabled onClick={() => send("SEND")}>
        {buttons[state]}
      </Button>
      <p role="status" className="text-muted-foreground text-sm">
        {messages[state]}
      </p>
    </div>
  );
}
