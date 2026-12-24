"use client";

import { buttonVariants, Field, FieldLabel, Textarea, useObjectUrl } from "glowyx-ui";
import { useMemo, useState } from "react";

export default function UseObjectUrlDownload() {
  const [text, setText] = useState("Oat milk\nCoffee, whole beans\nLemons");
  // In useMemo: a Blob made while rendering is a new one each time.
  const list = useMemo(() => new Blob([text], { type: "text/plain" }), [text]);
  const url = useObjectUrl(list);

  return (
    <div className="flex w-full max-w-sm flex-col gap-4">
      <Field>
        <FieldLabel>Shopping list</FieldLabel>
        <Textarea rows={4} value={text} onChange={(event) => setText(event.target.value)} />
      </Field>
      <a
        href={url}
        download="shopping-list.txt"
        className={buttonVariants({ variant: "outline", className: "self-start" })}
      >
        Download as text
      </a>
    </div>
  );
}
