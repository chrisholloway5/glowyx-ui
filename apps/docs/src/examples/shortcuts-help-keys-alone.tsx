"use client";

import { ShortcutKeys } from "glowyx-ui";

const settings = [
  { label: "Take a picture of the screen", keys: "mod+shift+4" },
  { label: "Go to the calendar", keys: "g then c" },
  { label: "Search", keys: ["/", "mod+f"] },
];

export default function ShortcutsHelpKeysAlone() {
  return (
    <div className="flex w-full max-w-md flex-col gap-6 text-sm">
      <p>
        Press <ShortcutKeys keys="mod+s" /> to save, and <ShortcutKeys keys="escape" /> to go back
        without saving.
      </p>
      <ul className="divide-y divide-border rounded-lg border border-border">
        {settings.map(({ label, keys }) => (
          <li key={label} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
            {label}
            <ShortcutKeys keys={keys} />
          </li>
        ))}
      </ul>
    </div>
  );
}
