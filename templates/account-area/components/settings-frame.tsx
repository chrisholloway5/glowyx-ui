"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { SettingsShell } from "@/components/settings-shell/settings-shell";
import { addressOf, inside } from "@/content/site";
import { useGo } from "@/lib/use-go";
import { useSession } from "./session";

/** The list of all settings beside the page that is open. */
export function SettingsFrame({ children }: { children: ReactNode }) {
  const push = useGo();
  const { me } = useSession();
  const path = addressOf(usePathname());
  return (
    <SettingsShell
      // As wide as the bar above it and the board with the keys, and on paper as wide as the panels.
      className="[--glowyx-container-width:70rem] print:[--glowyx-container-width:50rem]"
      gutter={4}
      path={path}
      // It belongs to another page of the list, and has a title of its own.
      {...(path === inside.bills.href && {
        pageTitle: inside.bills.title,
        pageDescription: inside.bills.description,
      })}
      router={{ push }}
      {...(me && { rights: me.rights, marks: me.marks, keeper: me.keeper })}
    >
      {children}
    </SettingsShell>
  );
}
