"use client";

import { Button, Field, FieldLabel, Input, Label, Switch, useCopy } from "glowyx-ui";
import { useRef, useState } from "react";

const code = "WREN-4410-TIDE";

export default function UseCopyFailed() {
  const { copy, status } = useCopy({ resetAfter: 6000 });
  const field = useRef<HTMLInputElement>(null);
  const [refuse, setRefuse] = useState(true);

  async function onCopy(button: Element) {
    // Only for this page: a text that never arrives fails as a refusal does.
    const source = refuse ? () => Promise.reject<string>(new Error("refused")) : code;
    if (!(await copy(source, { near: button }))) field.current?.select();
  }

  return (
    <div className="flex w-full max-w-sm flex-col gap-4">
      <Field>
        <FieldLabel>Recovery code</FieldLabel>
        <div className="flex gap-2">
          <Input ref={field} readOnly value={code} className="min-w-0 font-mono" />
          <Button variant="outline" onClick={(event) => onCopy(event.currentTarget)}>
            Copy
          </Button>
        </div>
      </Field>
      <p role="status" className="min-h-10 text-muted-foreground text-sm">
        {status === "copied" && "Copied. Keep it somewhere safe."}
        {status === "failed" &&
          "Your browser didn't allow it. The code is selected: press Ctrl+C, or Command+C on a Mac."}
      </p>
      <Label>
        <Switch checked={refuse} onCheckedChange={setRefuse} /> Act as a browser that refuses
      </Label>
    </div>
  );
}
