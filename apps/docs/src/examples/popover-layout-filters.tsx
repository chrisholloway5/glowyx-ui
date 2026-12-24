"use client";

import {
  Badge,
  Button,
  Checkbox,
  Label,
  Popover,
  PopoverBody,
  PopoverClose,
  PopoverContent,
  PopoverDescription,
  PopoverFooter,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from "glowyx-ui";
import { useState } from "react";

const cities = [
  "Amsterdam",
  "Athens",
  "Barcelona",
  "Berlin",
  "Copenhagen",
  "Dublin",
  "Helsinki",
  "Lisbon",
  "London",
  "Madrid",
  "Oslo",
  "Paris",
  "Prague",
  "Rome",
  "Stockholm",
  "Vienna",
  "Warsaw",
  "Zurich",
];

export default function PopoverLayoutFilters() {
  const [applied, setApplied] = useState<string[]>(["Lisbon", "Oslo"]);
  const [picked, setPicked] = useState(applied);

  return (
    // What was ticked but not applied is forgotten.
    <Popover onOpenChange={(open) => open && setPicked(applied)}>
      <PopoverTrigger render={<Button variant="outline" />}>
        City
        {applied.length > 0 && <Badge>{applied.length}</Badge>}
      </PopoverTrigger>
      <PopoverContent align="start" className="max-h-[min(24rem,var(--available-height))]">
        <PopoverHeader>
          <PopoverTitle>Filter by city</PopoverTitle>
          <PopoverDescription>Shows the orders from these places.</PopoverDescription>
        </PopoverHeader>
        <PopoverBody>
          {cities.map((city) => (
            <Label key={city} className="flex items-center gap-2.5 py-1.5 font-normal">
              <Checkbox
                checked={picked.includes(city)}
                onCheckedChange={(checked) =>
                  setPicked((now) =>
                    checked ? [...now, city] : now.filter((other) => other !== city),
                  )
                }
              />
              {city}
            </Label>
          ))}
        </PopoverBody>
        <PopoverFooter className="justify-between">
          <Button
            size="sm"
            variant="ghost"
            disabled={picked.length === 0}
            focusableWhenDisabled
            onClick={() => setPicked([])}
          >
            Clear
          </Button>
          <PopoverClose render={<Button size="sm" />} onClick={() => setApplied(picked)}>
            Apply
          </PopoverClose>
        </PopoverFooter>
      </PopoverContent>
    </Popover>
  );
}
