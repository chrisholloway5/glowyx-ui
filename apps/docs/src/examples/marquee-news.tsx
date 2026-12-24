"use client";

import { Button, Field, FieldDescription, FieldLabel, Input, Marquee } from "glowyx-ui";
import { useState } from "react";

const news = [
  { day: "Monday", text: "The reading room stays open until nine from now on." },
  { day: "Tuesday", text: "Forty new audiobooks, most of them crime." },
  { day: "Thursday", text: "Story hour moves to the garden while it is warm." },
  { day: "Friday", text: "Bring back three books at once and the late fee is waived." },
];

export default function MarqueeNews() {
  const [paused, setPaused] = useState(false);

  return (
    <div className="grid w-full max-w-2xl gap-8 sm:grid-cols-[minmax(0,1fr)_minmax(0,16rem)]">
      <form className="flex flex-col gap-4" onSubmit={(event) => event.preventDefault()}>
        <Field name="email">
          <FieldLabel>Email</FieldLabel>
          <Input type="email" autoComplete="email" required />
          <FieldDescription>One letter a month, with what is new on the shelves.</FieldDescription>
        </Field>
        <Button type="submit" className="self-start">
          Subscribe
        </Button>
      </form>
      <section aria-labelledby="library-news" className="min-w-0">
        <div className="flex items-center justify-between ps-3">
          <h3 id="library-news" className="font-medium text-sm">
            This week
          </h3>
          <Button
            variant="ghost"
            size="sm"
            className="min-w-24 motion-reduce:hidden"
            onClick={() => setPaused(!paused)}
          >
            {paused ? "Go on" : "Pause"}
          </Button>
        </div>
        <Marquee
          orientation="vertical"
          role="group"
          aria-labelledby="library-news"
          className="h-48"
          speed={0.5}
          gap={20}
          fade={32}
          paused={paused}
        >
          {news.map(({ day, text }) => (
            <p key={day} className="text-sm">
              <span className="block text-muted-foreground">{day}</span>
              {text}
            </p>
          ))}
        </Marquee>
      </section>
    </div>
  );
}
