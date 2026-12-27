"use client";

import {
  Badge,
  Button,
  Checkbox,
  Label,
  ResponsivePopover,
  ResponsivePopoverBody,
  ResponsivePopoverClose,
  ResponsivePopoverContent,
  ResponsivePopoverFooter,
  ResponsivePopoverHeader,
  ResponsivePopoverTitle,
  ResponsivePopoverTrigger,
} from "glowyx-ui";
import { useState } from "react";

const states = [
  "Waiting for payment",
  "Paid",
  "Being packed",
  "On its way",
  "Delivered",
  "Sent back",
];

export default function ResponsivePopoverFilters() {
  const [applied, setApplied] = useState<string[]>(["Paid", "Being packed"]);
  const [picked, setPicked] = useState(applied);

  return (
    // What was ticked but not applied is forgotten.
    <ResponsivePopover onOpenChange={(open) => open && setPicked(applied)}>
      <ResponsivePopoverTrigger render={<Button variant="outline" />}>
        Order state
        {applied.length > 0 && <Badge>{applied.length}</Badge>}
      </ResponsivePopoverTrigger>
      <ResponsivePopoverContent align="start">
        <ResponsivePopoverHeader>
          <ResponsivePopoverTitle>Show orders that are</ResponsivePopoverTitle>
        </ResponsivePopoverHeader>
        <ResponsivePopoverBody>
          {states.map((state) => (
            <Label
              key={state}
              className="flex items-center gap-2.5 py-1.5 font-normal in-data-[mode=sheet]:min-h-12 in-data-[mode=sheet]:text-base"
            >
              <Checkbox
                checked={picked.includes(state)}
                onCheckedChange={(checked) =>
                  setPicked((now) =>
                    checked ? [...now, state] : now.filter((other) => other !== state),
                  )
                }
              />
              {state}
            </Label>
          ))}
        </ResponsivePopoverBody>
        <ResponsivePopoverFooter>
          <Button size="sm" variant="ghost" onClick={() => setPicked([])}>
            Clear
          </Button>
          <ResponsivePopoverClose render={<Button size="sm" />} onClick={() => setApplied(picked)}>
            Apply
          </ResponsivePopoverClose>
        </ResponsivePopoverFooter>
      </ResponsivePopoverContent>
    </ResponsivePopover>
  );
}
