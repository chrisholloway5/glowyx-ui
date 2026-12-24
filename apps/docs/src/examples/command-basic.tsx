"use client";

import {
  Command,
  CommandEmpty,
  CommandInput,
  CommandItem,
  CommandItemText,
  CommandList,
  CommandShortcut,
} from "glowyx-ui";
import {
  FilePlus,
  FileText,
  Keyboard,
  type LucideIcon,
  Moon,
  Settings,
  UserPlus,
  Users,
} from "lucide-react";

interface Entry {
  label: string;
  icon: LucideIcon;
  hotkey?: string;
  /** Other words that find it. */
  words?: string[];
}

const commands: { label: string; items: Entry[] }[] = [
  {
    label: "Go to",
    items: [
      { label: "Documents", icon: FileText },
      { label: "Team", icon: Users, words: ["people", "members"] },
      { label: "Settings", icon: Settings, words: ["preferences"] },
    ],
  },
  {
    label: "Actions",
    items: [
      { label: "New document", icon: FilePlus, hotkey: "mod+shift+d" },
      { label: "Invite someone", icon: UserPlus, hotkey: "mod+i" },
      { label: "Dark mode", icon: Moon, words: ["theme", "night"] },
      { label: "Keyboard shortcuts", icon: Keyboard, hotkey: "mod+/" },
    ],
  },
];

export default function CommandBasic() {
  return (
    <Command
      variant="outline"
      className="max-w-md"
      items={commands}
      itemToKeywords={(item) => item.words}
      onItemClick={(item) => console.log(item.label)}
    >
      <CommandInput placeholder="Type a command or a page" />
      <CommandList<Entry>>
        {(item) => (
          <CommandItem>
            <item.icon aria-hidden="true" />
            <CommandItemText />
            {item.hotkey ? <CommandShortcut hotkey={item.hotkey} /> : null}
          </CommandItem>
        )}
      </CommandList>
      <CommandEmpty>{(query) => `Nothing is called “${query}”.`}</CommandEmpty>
    </Command>
  );
}
