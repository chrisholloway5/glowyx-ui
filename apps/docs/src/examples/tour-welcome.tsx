"use client";

import { Button, Tour, type TourStep } from "glowyx-ui";
import { BellIcon } from "lucide-react";
import { useState } from "react";

const steps: TourStep[] = [
  {
    id: "welcome",
    title: "Welcome to the choir",
    content: "Two things to know before you sing. It takes less than a minute.",
  },
  {
    id: "bell",
    target: "#tour-bell",
    title: "Rehearsals move",
    content: "When one does, the bell has a dot. Nothing else ever puts one there.",
  },
  {
    id: "bye",
    title: "See you on Tuesday",
    content: "At seven, in the hall behind the library. Bring water.",
  },
];

export default function TourWelcome() {
  const [open, setOpen] = useState(false);
  return (
    <div className="flex w-full max-w-sm flex-col gap-4">
      <div className="flex items-center justify-between rounded-xl border border-border p-4">
        <span className="font-medium text-sm">North Side Choir</span>
        <Button id="tour-bell" variant="ghost" size="icon" aria-label="News">
          <BellIcon aria-hidden="true" />
        </Button>
      </div>
      <Button variant="outline" size="sm" className="self-start" onClick={() => setOpen(true)}>
        First visit
      </Button>
      <Tour
        steps={steps}
        open={open}
        onOpenChange={setOpen}
        progress="bar"
        labels={{ next: "Go on", done: "Let's sing" }}
      />
    </div>
  );
}
