"use client";

import {
  Button,
  CardContent,
  FlipCard,
  FlipCardBack,
  FlipCardFront,
  FlipCardTrigger,
} from "glowyx-ui";
import { useState } from "react";

const questions = [
  { id: "moons", question: "How many moons does Mars have?", answer: "Two, Phobos and Deimos." },
  { id: "bones", question: "Where is the smallest bone?", answer: "In the ear: the stirrup." },
];

export default function FlipCardControlled() {
  const [open, setOpen] = useState<readonly string[]>([]);
  const all = open.length === questions.length;
  return (
    <div className="flex w-full max-w-xl flex-col items-center gap-4">
      <div className="grid w-full gap-4 sm:grid-cols-2">
        {questions.map(({ id, question, answer }) => (
          <FlipCard
            key={id}
            flipped={open.includes(id)}
            onFlippedChange={(flipped) =>
              setOpen((ids) => (flipped ? [...ids, id] : ids.filter((other) => other !== id)))
            }
          >
            <FlipCardFront>
              <CardContent className="flex flex-1 flex-col items-start justify-between gap-4">
                <p className="font-medium">{question}</p>
                <FlipCardTrigger variant="secondary" size="sm">
                  Answer
                </FlipCardTrigger>
              </CardContent>
            </FlipCardFront>
            <FlipCardBack>
              <CardContent className="flex flex-1 flex-col items-start justify-between gap-4">
                <p>{answer}</p>
                <FlipCardTrigger variant="secondary" size="sm">
                  Question
                </FlipCardTrigger>
              </CardContent>
            </FlipCardBack>
          </FlipCard>
        ))}
      </div>
      <Button variant="outline" onClick={() => setOpen(all ? [] : questions.map(({ id }) => id))}>
        {all ? "Show all questions" : "Show all answers"}
      </Button>
    </div>
  );
}
