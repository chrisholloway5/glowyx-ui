"use client";

import { Button, useLayoutMotion } from "glowyx-ui";
import { useId, useRef, useState } from "react";

const rooms = [
  { name: "Garden room", text: "Two beds, a door to the terrace, and the sun until noon." },
  { name: "Attic", text: "One wide bed under the roof. The stairs are steep." },
  { name: "Boat house", text: "Four bunks by the water, with a stove and a kitchen of its own." },
];

export default function UseLayoutMotionSize() {
  const [open, setOpen] = useState<string | null>("Attic");
  const list = useRef<HTMLUListElement>(null);
  const measure = useLayoutMotion(list, { size: true });
  const id = useId();

  return (
    <ul ref={list} className="flex min-h-72 w-full max-w-sm flex-col gap-2">
      {rooms.map(({ name, text }) => (
        <li
          key={name}
          data-motion-key={name}
          className="overflow-hidden rounded-lg border border-border bg-card text-card-foreground"
        >
          <div data-motion-steady="" className="p-3">
            <div className="flex items-center justify-between gap-4">
              <h3 className="font-medium text-sm">{name}</h3>
              <Button
                variant="ghost"
                size="sm"
                aria-expanded={open === name}
                aria-controls={`${id}-${name}`}
                aria-label={`${open === name ? "Less" : "More"} about ${name}`}
                onClick={() => {
                  measure();
                  setOpen(open === name ? null : name);
                }}
              >
                {open === name ? "Less" : "More"}
              </Button>
            </div>
            <p
              id={`${id}-${name}`}
              hidden={open !== name}
              className="pt-2 text-muted-foreground text-sm"
            >
              {text}
            </p>
          </div>
        </li>
      ))}
    </ul>
  );
}
