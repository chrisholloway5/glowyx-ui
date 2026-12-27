"use client";

import { IconButton, ViewSwap, ViewSwapPanel } from "glowyx-ui";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { useState } from "react";

const letters = [
  {
    name: "Ruth Adeyemi",
    text: "The table is back, and it doesn't wobble. My mother asked who made it new.",
  },
  {
    name: "Jonas Pihl",
    text: "They told me on the telephone that the chair wasn't worth the money. I sent it all the same. Now six people have sat on it at every dinner for a year, and I think of that call each time.",
  },
  { name: "Mei Tanaka", text: "Two weeks, as promised." },
];

export default function ViewSwapTallest() {
  const [at, setAt] = useState(0);
  const go = (by: number) => setAt((at + by + letters.length) % letters.length);
  return (
    <div className="w-full max-w-md">
      <ViewSwap value={at} variant="fade" height="tallest">
        {letters.map(({ name, text }, i) => (
          <ViewSwapPanel key={name} value={i}>
            <blockquote className="text-lg leading-8">{text}</blockquote>
            <p className="mt-3 text-muted-foreground text-sm">{name}</p>
          </ViewSwapPanel>
        ))}
      </ViewSwap>
      <div className="mt-6 flex items-center gap-2 border-border border-t pt-4">
        <IconButton label="Letter before" variant="ghost" onClick={() => go(-1)}>
          <ArrowLeft className="rtl:rotate-180" />
        </IconButton>
        <IconButton label="Next letter" variant="ghost" onClick={() => go(1)}>
          <ArrowRight className="rtl:rotate-180" />
        </IconButton>
        <p role="status" className="ms-auto text-muted-foreground text-sm">
          Letter {at + 1} of {letters.length}
        </p>
      </div>
    </div>
  );
}
