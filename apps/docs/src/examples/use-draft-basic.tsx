"use client";

import {
  Alert,
  AlertActions,
  AlertDescription,
  AlertTitle,
  Button,
  Input,
  Label,
  Textarea,
  useDraft,
} from "glowyx-ui";
import { useRef, useState } from "react";

const empty = { subject: "", message: "" };

function Request({ onSent }: { onSent: () => void }) {
  const [values, setValues] = useState(empty);
  const subject = useRef<HTMLInputElement>(null);
  const message = useRef<HTMLTextAreaElement>(null);
  const { found, restore, discard, clear, savedAt } = useDraft({ key: "example-request", values });

  return (
    <form
      className="grid gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        clear();
        onSent();
      }}
    >
      {found && (
        <Alert role="status">
          <AlertTitle>You have an unfinished request</AlertTitle>
          <AlertDescription>{found.values.subject || "It has no subject yet."}</AlertDescription>
          <AlertActions>
            <Button
              size="sm"
              onClick={() => {
                setValues(restore());
                message.current?.focus();
              }}
            >
              Continue with it
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                discard();
                subject.current?.focus();
              }}
            >
              Start again
            </Button>
          </AlertActions>
        </Alert>
      )}
      <div className="grid gap-2">
        <Label htmlFor="request-subject">Subject</Label>
        <Input
          ref={subject}
          id="request-subject"
          value={values.subject}
          onChange={(event) => setValues({ ...values, subject: event.target.value })}
        />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="request-message">What happened?</Label>
        <Textarea
          ref={message}
          id="request-message"
          value={values.message}
          onChange={(event) => setValues({ ...values, message: event.target.value })}
        />
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit">Send</Button>
        <p className="text-muted-foreground text-sm">
          {savedAt === null ? "Not saved yet" : "Saved on this device"}
        </p>
      </div>
    </form>
  );
}

export default function UseDraftBasic() {
  const [open, setOpen] = useState(true);
  return (
    <div className="flex w-full max-w-md flex-col gap-4">
      {open ? (
        <Request onSent={() => setOpen(false)} />
      ) : (
        <p className="text-sm">The form is closed. Open it to see what was kept.</p>
      )}
      <Button variant="ghost" className="self-start" onClick={() => setOpen(!open)}>
        {open ? "Leave the form" : "Open the form"}
      </Button>
    </div>
  );
}
