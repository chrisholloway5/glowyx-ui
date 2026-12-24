"use client";

import { Button, Tabs, TabsContent, TabsList, TabsTrigger, useAutoAdvance } from "glowyx-ui";
import { PauseIcon, PlayIcon } from "lucide-react";
import { useRef, useState } from "react";

const features = [
  {
    name: "Plan",
    title: "See the week before it starts",
    text: "Drag a job to another day, and everyone it concerns gets the new time.",
  },
  {
    name: "Share",
    title: "One link for the whole crew",
    text: "Nobody needs an account to look. Only the people you invite can change a job.",
  },
  {
    name: "Bill",
    title: "Hours become an invoice",
    text: "Finished jobs collect in a draft. Check it on Friday and send it.",
  },
];

export default function UseAutoAdvanceTabs() {
  const region = useRef<HTMLDivElement>(null);
  const [value, setValue] = useState(0);
  const { playing, canPlay, toggle, stop, progress } = useAutoAdvance({
    ref: region,
    count: features.length,
    value,
    onValueChange: setValue,
  });

  return (
    <Tabs
      ref={region}
      value={value}
      onValueChange={(next: number) => {
        stop();
        setValue(next);
      }}
      className="w-full max-w-md"
    >
      <div className="flex items-center gap-2">
        {/* First for the keyboard, last in the row: the tabs stay in place when it appears. */}
        {canPlay && (
          <Button
            size="icon"
            variant="ghost"
            className="order-last"
            aria-label={playing ? "Stop changing" : "Start changing"}
            onClick={toggle}
          >
            {playing ? <PauseIcon /> : <PlayIcon />}
          </Button>
        )}
        {/* A click on the tab that is open already stops it too. */}
        <TabsList aria-label="What you can do" onClick={stop}>
          {features.map((feature, index) => (
            <TabsTrigger
              key={feature.name}
              value={index}
              className={playing ? "after:bg-primary/25" : undefined}
            >
              {feature.name}
              {playing && index === value && (
                <span
                  key={progress.key}
                  aria-hidden="true"
                  style={progress.style}
                  className="absolute inset-x-3 bottom-0.5 h-0.5 origin-left animate-[time-goes_linear_both] rounded-full bg-primary rtl:origin-right forced-colors:hidden"
                />
              )}
            </TabsTrigger>
          ))}
        </TabsList>
      </div>
      {features.map((feature, index) => (
        <TabsContent
          key={feature.name}
          value={index}
          className="min-h-32 rounded-lg border border-border p-5"
        >
          <p className="font-medium">{feature.title}</p>
          <p className="mt-1 text-muted-foreground text-sm">{feature.text}</p>
        </TabsContent>
      ))}
      <style>{"@keyframes time-goes { from { transform: scaleX(0) } }"}</style>
    </Tabs>
  );
}
