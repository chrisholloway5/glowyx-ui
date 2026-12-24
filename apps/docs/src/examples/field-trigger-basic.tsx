"use client";

import {
  FieldTrigger,
  FieldTriggerValue,
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from "glowyx-ui";
import { useState } from "react";

const covers = [
  { name: "Dusk", image: "linear-gradient(160deg, #312e81, #a855f7 60%, #fb923c)" },
  { name: "Lagoon", image: "linear-gradient(160deg, #0c4a6e, #0d9488 55%, #a7f3d0)" },
  { name: "Orchard", image: "linear-gradient(160deg, #14532d, #65a30d 55%, #fde68a)" },
  { name: "Ember", image: "linear-gradient(160deg, #450a0a, #dc2626 55%, #fbbf24)" },
  { name: "Mist", image: "linear-gradient(160deg, #334155, #94a3b8 55%, #f1f5f9)" },
  { name: "Petal", image: "linear-gradient(160deg, #831843, #ec4899 55%, #fce7f3)" },
];

export default function FieldTriggerBasic() {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("Dusk");
  const chosen = covers.find((cover) => cover.name === name);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <FieldTrigger
            aria-label="Cover"
            className="w-64 max-w-full"
            icon={
              <span
                className="size-5 rounded-sm forced-color-adjust-none"
                style={{ backgroundImage: chosen?.image }}
              />
            }
          >
            <FieldTriggerValue>{name}</FieldTriggerValue>
          </FieldTrigger>
        }
      />
      <PopoverContent sideOffset={6} className="w-(--anchor-width)">
        <PopoverTitle>Covers</PopoverTitle>
        <div className="grid grid-cols-3 gap-3">
          {covers.map((cover) => (
            <button
              key={cover.name}
              type="button"
              aria-pressed={cover.name === name}
              className="group cursor-pointer rounded-md text-xs focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring"
              onClick={() => {
                setName(cover.name);
                setOpen(false);
              }}
            >
              <span
                className="mb-1 block h-12 forced-color-adjust-none rounded-md ring-offset-2 ring-offset-popover group-aria-pressed:ring-2 group-aria-pressed:ring-primary"
                style={{ backgroundImage: cover.image }}
              />
              {cover.name}
            </button>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}
