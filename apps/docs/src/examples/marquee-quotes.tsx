"use client";

import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Marquee,
} from "glowyx-ui";
import { useState } from "react";

const first = [
  { name: "Ana Silva", role: "Designer", text: "The handover took ten minutes, not two days." },
  { name: "Ben Okafor", role: "Engineer", text: "One place to look, and it is up to date." },
  { name: "Chloé Martin", role: "Founder", text: "We stopped asking each other for the file." },
];
const second = [
  { name: "Dev Patel", role: "Support", text: "I can answer while I am still on the call." },
  { name: "Elin Berg", role: "Product", text: "The plan and the work finally agree." },
  { name: "Femi Ade", role: "Finance", text: "Month end is a morning now, not a week." },
];

const cards = (people: typeof first) =>
  people.map(({ name, role, text }) => (
    <Card key={name} className="w-72">
      <CardHeader>
        <CardTitle>{name}</CardTitle>
        <CardDescription>{role}</CardDescription>
      </CardHeader>
      <CardContent>{text}</CardContent>
    </Card>
  ));

export default function MarqueeQuotes() {
  const [paused, setPaused] = useState(false);

  return (
    <div className="flex w-full flex-col items-center gap-2">
      <Button
        variant="ghost"
        size="sm"
        className="motion-reduce:hidden"
        onClick={() => setPaused(!paused)}
      >
        {paused ? "Resume motion" : "Pause motion"}
      </Button>
      <Marquee role="group" aria-label="What people say, first row" gap={24} paused={paused}>
        {cards(first)}
      </Marquee>
      <Marquee
        role="group"
        aria-label="What people say, second row"
        gap={24}
        speed={0.75}
        reverse
        paused={paused}
      >
        {cards(second)}
      </Marquee>
    </div>
  );
}
