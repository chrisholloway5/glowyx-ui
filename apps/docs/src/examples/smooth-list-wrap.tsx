"use client";

import { Button, SmoothList, SmoothListItem } from "glowyx-ui";
import { PlusIcon, XIcon } from "lucide-react";
import { useState } from "react";

const all = ["Vegetarian", "Under 30 minutes", "One pot", "For guests", "Spicy", "With leftovers"];

export default function SmoothListWrap() {
  const [chosen, setChosen] = useState(["Under 30 minutes", "One pot"]);
  // What is chosen stands first, and the rest keeps its order.
  const words = [...chosen, ...all.filter((word) => !chosen.includes(word))];

  return (
    <SmoothList aria-label="What to cook" className="flex w-full max-w-md flex-wrap gap-2">
      {words.map((word) => {
        const isOn = chosen.includes(word);
        return (
          <SmoothListItem key={word}>
            <Button
              size="sm"
              variant={isOn ? "default" : "outline"}
              aria-pressed={isOn}
              onClick={() =>
                setChosen(isOn ? chosen.filter((one) => one !== word) : [...chosen, word])
              }
            >
              {word}
              {isOn ? <XIcon aria-hidden="true" /> : <PlusIcon aria-hidden="true" />}
            </Button>
          </SmoothListItem>
        );
      })}
    </SmoothList>
  );
}
