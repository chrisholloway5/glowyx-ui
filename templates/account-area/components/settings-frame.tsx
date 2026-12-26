"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { addressOf } from "@/content/site";
import { useGo } from "@/lib/use-go";
import { useSession } from "./session";
import { SettingsShell } from "./settings-shell/settings-shell";

/** The list of all settings beside the page that is open. */
export function SettingsFrame({ children }: { children: ReactNode }) {
  const push = useGo();
  const { me } = useSession();
  return (
    <SettingsShell
      size="xl"
      path={addressOf(usePathname())}
      router={{ push }}
      {...(me && { rights: me.rights, marks: me.marks, keeper: me.keeper })}
    >
      {children}
    </SettingsShell>
  );
}
