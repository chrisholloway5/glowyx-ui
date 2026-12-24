"use client";

import {
  Button,
  Command,
  CommandEmpty,
  CommandInput,
  CommandItem,
  CommandItemText,
  CommandList,
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "glowyx-ui";
import { Check, Tag } from "lucide-react";
import { useState } from "react";

const labels = [
  { label: "Bug", color: "bg-destructive" },
  { label: "Idea", color: "bg-info" },
  { label: "Documentation", color: "bg-success" },
  { label: "Good first task", color: "bg-warning" },
  { label: "Waiting for an answer", color: "bg-muted-foreground" },
];

type IssueLabel = (typeof labels)[number];

export default function CommandPopover() {
  const [open, setOpen] = useState(false);
  const [chosen, setChosen] = useState("Idea");
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger render={<Button variant="outline" />}>
        <Tag aria-hidden="true" />
        {chosen}
      </PopoverTrigger>
      <PopoverContent aria-label="Choose a label" align="start" className="w-64 p-0">
        <Command
          size="sm"
          label="Labels"
          items={labels}
          onItemClick={(item) => {
            setChosen(item.label);
            setOpen(false);
          }}
        >
          <CommandInput placeholder="Find a label" />
          <CommandList<IssueLabel>>
            {(item) => (
              <CommandItem>
                <span aria-hidden="true" className={`size-2.5 rounded-full ${item.color}`} />
                <CommandItemText />
                {item.label === chosen ? (
                  <Check role="img" aria-label="chosen" className="ms-auto" />
                ) : null}
              </CommandItem>
            )}
          </CommandList>
          <CommandEmpty>No label has that name.</CommandEmpty>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
