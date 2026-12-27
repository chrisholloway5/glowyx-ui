"use client";

import { hotkeyParts, Kbd, usePlatform } from "glowyx-ui";

const shortcuts = [
  { name: "Search", keys: "mod+k" },
  { name: "Save", keys: "mod+s" },
  { name: "Undo", keys: "mod+z" },
];

export default function UsePlatformKeys() {
  const { isApple } = usePlatform();

  return (
    <ul className="w-full max-w-60 divide-y divide-border rounded-md border border-border">
      {shortcuts.map(({ name, keys }) => (
        <li key={keys} className="flex items-center justify-between px-3 py-2 text-sm">
          {name}
          <span dir="ltr" className="flex gap-1">
            {hotkeyParts(keys, isApple ? "apple" : "other").map((part) => (
              <Kbd key={part}>{part}</Kbd>
            ))}
          </span>
        </li>
      ))}
    </ul>
  );
}
