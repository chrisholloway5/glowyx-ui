"use client";

import { ShortcutsHelp, ShortcutsHelpContent } from "glowyx-ui";
import { keyGroups } from "@/content/keys";
import { pages } from "@/content/site";
import { useSettings } from "@/lib/use-settings";

export function KeysHelp(props: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const { letters } = useSettings();
  return (
    <ShortcutsHelp hotkey={null} {...props}>
      <ShortcutsHelpContent
        groups={keyGroups}
        footer={
          <p className="text-muted-foreground text-sm">
            {letters ? "Single letters can be switched off" : "Single letters are switched off"} in
            the{" "}
            <a className="text-foreground underline underline-offset-4" href={pages.settings.href}>
              settings
            </a>
            .
          </p>
        }
      />
    </ShortcutsHelp>
  );
}
