"use client";

import { Button, Input, Label, useEyeDropper } from "glowyx-ui";
import { PipetteIcon } from "lucide-react";
import { useId, useState } from "react";

interface ColourProps {
  label: string;
  value: string;
  onValueChange: (colour: string) => void;
}

function Colour({ label, value, onValueChange }: ColourProps) {
  const id = useId();
  const { supported, picking, pick } = useEyeDropper();

  const choose = async () => {
    const picked = await pick();
    if (picked) onValueChange(picked);
  };

  return (
    <div className="flex min-w-0 flex-1 basis-40 flex-col gap-2">
      <Label htmlFor={id}>{label}</Label>
      <div className="flex gap-2">
        <Input
          id={id}
          value={value}
          onChange={(event) => onValueChange(event.target.value)}
          spellCheck={false}
          autoComplete="off"
          dir="ltr"
        />
        {supported && (
          <Button
            variant="outline"
            size="icon"
            aria-label={`Pick: ${label}`}
            disabled={picking}
            focusableWhenDisabled
            onClick={choose}
          >
            <PipetteIcon />
          </Button>
        )}
      </div>
    </div>
  );
}

export default function UseEyeDropperContrast() {
  const [ground, setGround] = useState("#0f172a");
  const [text, setText] = useState("#f8fafc");

  return (
    <div className="flex w-full max-w-md flex-col gap-5 rounded-xl border border-border bg-card p-6 text-card-foreground">
      <div className="flex flex-wrap gap-4">
        <Colour label="Ground" value={ground} onValueChange={setGround} />
        <Colour label="Text" value={text} onValueChange={setText} />
      </div>
      <div
        className="rounded-lg p-6 forced-color-adjust-none"
        style={{ backgroundColor: ground, color: text }}
      >
        <p className="font-medium text-lg">The library stays open tonight.</p>
        <p className="text-sm">Come in out of the weather. There is tea on the second floor.</p>
      </div>
    </div>
  );
}
