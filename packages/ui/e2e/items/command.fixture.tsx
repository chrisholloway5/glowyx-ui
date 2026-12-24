import {
  Command,
  CommandEmpty,
  CommandInput,
  CommandItem,
  CommandItemText,
  CommandList,
  CommandShortcut,
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

const groups = ["Fruit", "Trees"].map((label) => ({
  label,
  items: Array.from({ length: 12 }, (_, i) => ({ label: `${label} ${i + 1}` })),
}));
type Entry = (typeof groups)[number]["items"][number];

const labels = [{ label: "Bug" }, { label: "Idea" }];

function Page() {
  const [last, setLast] = useState("nothing");
  const [open, setOpen] = useState(false);
  return (
    <>
      <Command
        label="Plants"
        variant="outline"
        items={groups}
        onItemClick={(item) => setLast(item.label)}
      >
        <CommandInput />
        <CommandList<Entry>>
          {() => (
            <CommandItem>
              <CommandItemText />
              <CommandShortcut hotkey="ctrl+k" />
            </CommandItem>
          )}
        </CommandList>
        <CommandEmpty>Nothing found.</CommandEmpty>
      </Command>
      <output>{last}</output>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger>Choose</PopoverTrigger>
        <PopoverContent aria-label="Labels">
          <Command label="Label" items={labels} onItemClick={() => setOpen(false)}>
            <CommandInput />
            <CommandList />
          </Command>
        </PopoverContent>
      </Popover>
      <div style={{ height: 3000 }} />
    </>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<Page />);
