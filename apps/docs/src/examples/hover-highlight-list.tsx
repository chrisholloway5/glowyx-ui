"use client";

import { HoverHighlight, HoverHighlightItem } from "glowyx-ui";
import { BellIcon, KeyRoundIcon, type LucideIcon, UserIcon } from "lucide-react";
import { useState } from "react";

const settings: { name: string; icon: LucideIcon; about: string }[] = [
  { name: "Profile", icon: UserIcon, about: "Your name, your picture and your time zone." },
  { name: "Notifications", icon: BellIcon, about: "What we write to you about, and how often." },
  { name: "Security", icon: KeyRoundIcon, about: "Your password and the devices you use." },
];

export default function HoverHighlightList() {
  const [name, setName] = useState<string | null>(null);
  return (
    <div className="flex w-full max-w-md flex-col gap-3">
      <HoverHighlight onHighlightChange={setName}>
        <ul>
          {settings.map(({ name, icon: Icon }) => (
            <li key={name}>
              <HoverHighlightItem
                value={name}
                render={
                  <a
                    href={`#${name.toLowerCase()}`}
                    className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring"
                  >
                    <Icon aria-hidden="true" className="size-4 text-muted-foreground" />
                    {name}
                  </a>
                }
              />
            </li>
          ))}
        </ul>
      </HoverHighlight>
      <p className="min-h-10 px-3 text-muted-foreground text-sm">
        {settings.find((setting) => setting.name === name)?.about ??
          "Point at a setting to read what is in it."}
      </p>
    </div>
  );
}
