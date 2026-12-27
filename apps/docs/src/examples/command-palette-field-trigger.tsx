"use client";

import {
  CommandEmpty,
  CommandInput,
  CommandItem,
  CommandItemText,
  CommandList,
  CommandPalette,
  CommandPaletteContent,
  CommandPaletteTrigger,
  CommandShortcut,
} from "glowyx-ui";
import { CalendarDays, FolderOpen, type LucideIcon, Plus, Settings, Sprout } from "lucide-react";

interface Entry {
  label: string;
  icon: LucideIcon;
  href: string;
  hotkey?: string;
}

const entries: Entry[] = [
  { label: "Projects", icon: FolderOpen, href: "#projects" },
  { label: "Calendar", icon: CalendarDays, href: "#calendar" },
  { label: "Settings", icon: Settings, href: "#settings", hotkey: "mod+," },
  { label: "New project", icon: Plus, href: "#new-project", hotkey: "mod+shift+n" },
];

export default function CommandPaletteFieldTrigger() {
  return (
    <header className="flex w-full items-center gap-4 rounded-xl border border-border bg-card px-4 py-2.5">
      <span className="flex items-center gap-2 font-semibold">
        <Sprout aria-hidden="true" className="size-5 text-primary" />
        <span className="max-sm:sr-only">Allotment</span>
      </span>
      <CommandPalette hotkey={["mod+k", "/"]}>
        <CommandPaletteTrigger size="sm" className="ms-auto">
          Search or jump to…
        </CommandPaletteTrigger>
        <CommandPaletteContent<Entry> items={entries}>
          <CommandInput placeholder="Where to?" />
          <CommandList<Entry>>
            {(entry) => (
              <CommandItem render={<a href={entry.href} />}>
                <entry.icon aria-hidden="true" />
                <CommandItemText />
                {entry.hotkey ? <CommandShortcut hotkey={entry.hotkey} /> : null}
              </CommandItem>
            )}
          </CommandList>
          <CommandEmpty>{(query) => `Nothing is called “${query}”.`}</CommandEmpty>
        </CommandPaletteContent>
      </CommandPalette>
    </header>
  );
}
