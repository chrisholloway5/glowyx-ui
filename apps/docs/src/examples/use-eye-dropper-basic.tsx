"use client";

import { Button, Input, Label, useEyeDropper } from "glowyx-ui";
import { PipetteIcon } from "lucide-react";
import { useId, useState } from "react";

export default function UseEyeDropperBasic() {
  const id = useId();
  const { supported, picking, pick } = useEyeDropper();
  const [colour, setColour] = useState("#1e90ff");

  const choose = async () => {
    const picked = await pick();
    // Escape picks nothing, and what was there stays.
    if (picked) setColour(picked);
  };

  return (
    <div className="flex w-full max-w-sm flex-col gap-2 rounded-xl border border-border bg-card p-6 text-card-foreground">
      <Label htmlFor={id}>Colour of the brand</Label>
      <div className="flex flex-wrap items-center gap-2">
        <span
          className="size-9 shrink-0 rounded-md border border-border forced-color-adjust-none"
          style={{ backgroundColor: colour }}
        />
        <Input
          id={id}
          value={colour}
          onChange={(event) => setColour(event.target.value)}
          spellCheck={false}
          autoComplete="off"
          dir="ltr"
          className="flex-1 basis-28"
        />
        {/* Many browsers have no dropper. The field is there for everybody. */}
        {supported && (
          <Button variant="outline" disabled={picking} focusableWhenDisabled onClick={choose}>
            <PipetteIcon />
            Pick
          </Button>
        )}
      </div>
    </div>
  );
}
