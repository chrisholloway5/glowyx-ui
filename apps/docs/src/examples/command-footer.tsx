"use client";

import {
  Command,
  CommandEmpty,
  CommandFooter,
  CommandInput,
  CommandItem,
  CommandItemText,
  CommandList,
  CommandStatus,
  Kbd,
} from "glowyx-ui";
import { Archive, Copy, Pencil, Trash2 } from "lucide-react";

const actions = [
  { label: "Rename", icon: Pencil },
  { label: "Duplicate", icon: Copy },
  { label: "Move to the archive", icon: Archive },
  { label: "Delete for good", icon: Trash2, locked: true },
];

type Action = (typeof actions)[number];

export default function CommandWithFooter() {
  return (
    <Command
      variant="outline"
      className="max-w-md"
      label="Actions for this file"
      items={actions}
      isItemDisabled={(action: Action) => action.locked === true}
    >
      <CommandInput placeholder="What do you want to do?" />
      <CommandList<Action>>
        {(action) => (
          <CommandItem>
            <action.icon aria-hidden="true" />
            <CommandItemText />
            {action.locked ? (
              <span className="ms-auto text-xs">Only the owner can do this</span>
            ) : null}
          </CommandItem>
        )}
      </CommandList>
      <CommandEmpty />
      <CommandFooter>
        <CommandStatus className="me-auto" />
        <span className="flex items-center gap-1.5">
          <Kbd>↑</Kbd>
          <Kbd>↓</Kbd> to move
        </span>
        <span className="flex items-center gap-1.5">
          <Kbd>↩</Kbd> to choose
        </span>
      </CommandFooter>
    </Command>
  );
}
