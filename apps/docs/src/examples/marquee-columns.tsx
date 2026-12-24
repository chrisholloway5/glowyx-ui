"use client";

import { Button, Card, CardContent, CardFooter, Marquee } from "glowyx-ui";
import { useState } from "react";

const quotes = [
  { name: "Ana Silva", role: "Designer", text: "The handover took ten minutes, not two days." },
  { name: "Ben Okafor", role: "Engineer", text: "One place to look, and it is up to date." },
  {
    name: "Chloé Martin",
    role: "Founder",
    text: "We stopped asking each other for the latest file. It sounds small, and it gave us our mornings back.",
  },
  { name: "Dev Patel", role: "Support", text: "I can answer while I am still on the call." },
  {
    name: "Elin Berg",
    role: "Product",
    text: "The plan and the work finally agree, and when they don't we notice on the same day.",
  },
  { name: "Femi Ade", role: "Finance", text: "Month end is a morning now, not a week." },
  { name: "Greta Lind", role: "Editor", text: "Nobody has mailed me a spreadsheet since spring." },
  {
    name: "Hugo Costa",
    role: "Operations",
    text: "New people find their way in the first week without a tour. That never happened before.",
  },
  { name: "Ines Moreau", role: "Research", text: "It remembers what we decided, and why." },
];

const cards = (people: typeof quotes) =>
  people.map(({ name, role, text }) => (
    <Card key={name}>
      <CardContent>{text}</CardContent>
      <CardFooter className="flex-col items-start text-sm">
        <span className="font-medium">{name}</span>
        <span className="text-muted-foreground">{role}</span>
      </CardFooter>
    </Card>
  ));

export default function MarqueeColumns() {
  const [paused, setPaused] = useState(false);
  const column = { orientation: "vertical", role: "group", gap: 16, paused } as const;

  return (
    <div className="flex w-full flex-col items-center gap-4">
      <Button
        variant="ghost"
        size="sm"
        className="motion-reduce:hidden"
        onClick={() => setPaused(!paused)}
      >
        {paused ? "Resume motion" : "Pause motion"}
      </Button>
      {/* A phone has room for one column, so that one holds every quote. */}
      <Marquee {...column} aria-label="What people say" className="h-96 max-w-sm sm:hidden">
        {cards(quotes)}
      </Marquee>
      <div className="hidden w-full max-w-3xl grid-cols-3 sm:grid">
        <Marquee {...column} aria-label="What people say, first column" className="h-96">
          {cards(quotes.slice(0, 3))}
        </Marquee>
        <Marquee {...column} reverse aria-label="What people say, second column" className="h-96">
          {cards(quotes.slice(3, 6))}
        </Marquee>
        <Marquee
          {...column}
          speed={0.8}
          aria-label="What people say, third column"
          className="h-96"
        >
          {cards(quotes.slice(6))}
        </Marquee>
      </div>
    </div>
  );
}
