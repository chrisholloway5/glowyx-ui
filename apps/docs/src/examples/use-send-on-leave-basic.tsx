"use client";

import { Button, Label, Switch, Textarea, useSendOnLeave } from "glowyx-ui";
import { useState } from "react";

export default function UseSendOnLeaveBasic() {
  const [note, setNote] = useState("");
  // Off at first: this page has no server that would take the note.
  const [on, setOn] = useState(false);
  const [said, setSaid] = useState("");
  const { sendNow } = useSendOnLeave("/api/notes", () => (note ? { note } : null), {
    enabled: on,
    onSent: (ok) => setSaid(ok ? "The server has it" : "The server didn't take it"),
  });

  return (
    <div className="flex w-full max-w-sm flex-col items-start gap-3">
      <Label htmlFor="note">A note for the next shift</Label>
      <Textarea id="note" value={note} onChange={(event) => setNote(event.target.value)} />
      <Label>
        <Switch checked={on} onCheckedChange={setOn} />
        Send it when I leave
      </Label>
      <Button
        variant="outline"
        onClick={() => {
          if (!sendNow()) setSaid("Nothing new to send");
        }}
      >
        Send now
      </Button>
      <p role="status" className="min-h-5 text-muted-foreground text-sm">
        {said}
      </p>
    </div>
  );
}
