"use client";

import {
  Avatar,
  AvatarFallback,
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxItem,
  ComboboxList,
  ComboboxSearch,
  ComboboxTrigger,
  ComboboxValue,
} from "glowyx-ui";
import { FolderIcon } from "lucide-react";
import { useEffect, useState } from "react";
import type { CombinationOf } from "../content/item.ts";
import type searchableSelect from "../content/items/searchable-select.ts";

const names = ["Harbour", "Hillside", "Meadow", "Orchard"];

export default function SearchableSelectVariant({
  size,
  variant,
  content,
  state,
}: CombinationOf<typeof searchableSelect>) {
  const drawn = state === "open" || state === "empty";
  const [box, setBox] = useState<HTMLDivElement | null>(null);
  // By hand, because React 18 has no `inert` that is true.
  useEffect(() => void box?.toggleAttribute("inert", drawn), [box, drawn]);
  return (
    // An open one is only looked at here: each would take the focus from the next.
    <div ref={setBox} className={drawn ? "h-64 w-56" : "w-56 max-w-full"}>
      <Combobox
        items={names}
        defaultValue={state === "placeholder" ? null : "Hillside"}
        disabled={state === "disabled"}
        readOnly={state === "read-only"}
        // The list stays open whatever is pressed beside it.
        {...(drawn && { open: true })}
        {...(state === "empty" && { inputValue: "Lake" })}
      >
        <ComboboxTrigger
          aria-label="Site"
          size={size}
          variant={variant}
          placeholder="Choose a site"
          icon={content === "icon and text" && <FolderIcon />}
          showClear={state === "default"}
          aria-invalid={state === "invalid" || undefined}
        >
          <ComboboxValue>
            {content === "picture and text"
              ? (name: string) => (
                  <>
                    <Avatar size="xs" aria-hidden="true">
                      <AvatarFallback>{name[0]}</AvatarFallback>
                    </Avatar>
                    <span>{name}</span>
                  </>
                )
              : undefined}
          </ComboboxValue>
        </ComboboxTrigger>
        <ComboboxContent
          container={box}
          initialFocus={false}
          // Below its trigger, even at the end of the window.
          collisionPadding={-9999}
        >
          <ComboboxSearch placeholder="Find a site" />
          <ComboboxEmpty>No site found.</ComboboxEmpty>
          <ComboboxList>
            {(name: string) => (
              <ComboboxItem key={name} value={name}>
                {name}
              </ComboboxItem>
            )}
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
    </div>
  );
}
