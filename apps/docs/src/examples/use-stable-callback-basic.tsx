"use client";

import { Field, FieldLabel, Textarea, useStableCallback } from "glowyx-ui";
import { useEffect, useState } from "react";

export default function UseStableCallbackBasic() {
  const [text, setText] = useState("Dear all, the kiln is warm again.");
  const [saved, setSaved] = useState(text);
  const save = useStableCallback(() => setSaved(text));

  // The timer starts once. With `text` in this list each key would start it again, and it would
  // never run out while somebody types.
  useEffect(() => {
    const timer = setInterval(save, 3000);
    return () => clearInterval(timer);
  }, [save]);

  return (
    <div className="flex w-full max-w-sm flex-col gap-2">
      <Field>
        <FieldLabel>Letter</FieldLabel>
        <Textarea value={text} onChange={(event) => setText(event.target.value)} />
      </Field>
      <p className="text-muted-foreground text-sm">
        {saved === text ? "Everything is saved." : "Saves every three seconds."}
      </p>
    </div>
  );
}
