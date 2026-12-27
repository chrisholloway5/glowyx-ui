"use client";

import { Button, Field, FieldLabel, OTPField, useSmsCode } from "glowyx-ui";
import { useRef, useState } from "react";

export default function UseSmsCodeAgain() {
  const [attempt, setAttempt] = useState(0);
  const [code, setCode] = useState("");
  const field = useRef<HTMLInputElement>(null);
  const { waiting } = useSmsCode(setCode, { enabled: attempt > 0, attempt, timeout: 60_000 });

  const send = () => {
    // Your request to the server goes here. Each press waits for the newest message alone.
    setAttempt((count) => count + 1);
    setCode("");
    field.current?.focus();
  };

  return (
    <div className="flex flex-col items-start gap-4">
      <Field name="code">
        <FieldLabel>Code from the text message</FieldLabel>
        <OTPField inputRef={field} value={code} onValueChange={setCode} />
      </Field>
      <Button variant="outline" onClick={send}>
        {attempt > 0 ? "Send another code" : "Send me a code"}
      </Button>
      <p role="status" className="min-h-5 text-muted-foreground text-sm">
        {attempt > 0 &&
          `Message ${attempt} is on its way.${waiting ? " Its code may fill itself." : ""}`}
      </p>
    </div>
  );
}
