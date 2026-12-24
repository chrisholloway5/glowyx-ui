import {
  Command,
  CommandEmpty,
  CommandInput,
  CommandItem,
  CommandItemText,
  CommandList,
  CommandShortcut,
} from "glowyx-ui";
import { FilePlus, FileText } from "lucide-react";
import type { CombinationOf } from "../content/item.ts";
import type command from "../content/items/command.ts";

const items = [
  { label: "New document", icon: FilePlus, hotkey: "mod+d" },
  { label: "Documents", icon: FileText },
];

type Entry = (typeof items)[number];

export default function CommandVariant({ variant, size, state }: CombinationOf<typeof command>) {
  return (
    <Command
      label="Commands"
      variant={variant}
      size={size}
      className="w-64 max-w-full"
      items={state === "empty" || state === "loading" ? [] : items}
      loading={state === "loading"}
      error={state === "error" ? "The search didn't answer." : null}
      defaultQuery={state === "empty" ? "invoice" : "doc"}
    >
      <CommandInput placeholder="Search" />
      <CommandList<Entry>>
        {(item) => (
          <CommandItem>
            <item.icon aria-hidden="true" />
            <CommandItemText />
            {item.hotkey ? <CommandShortcut hotkey={item.hotkey} /> : null}
          </CommandItem>
        )}
      </CommandList>
      <CommandEmpty>Nothing found.</CommandEmpty>
    </Command>
  );
}
