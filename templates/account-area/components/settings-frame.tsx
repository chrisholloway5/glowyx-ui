"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { SettingsShell } from "@/components/settings-shell/settings-shell";
import { groups } from "@/components/settings-shell/settings-shell-data";
import { addressOf, inside } from "@/content/site";
import type { Right } from "@/lib/rights";
import { useGo } from "@/lib/use-go";
import { useSession } from "./session";

/** Without the panels that aren't there for somebody, or the search would lead to nothing. */
const groupsFor = (rights: readonly Right[]) =>
  groups.map((group) => ({
    ...group,
    pages: group.pages.map(({ places = [], ...page }) => ({
      ...page,
      places: places.filter(({ right }) => !right || rights.includes(right)),
    })),
  }));

/** The list of all settings beside the page that is open. */
export function SettingsFrame({ children }: { children: ReactNode }) {
  const push = useGo();
  const { me } = useSession();
  // Some hosts put a slash at the end.
  const path = addressOf(usePathname().replace(/\/$/, ""));
  return (
    <SettingsShell
      // As wide as the bar above it and the board with the keys, and on paper as wide as the panels.
      className="[--glowyx-container-width:70rem] print:[--glowyx-container-width:50rem]"
      gutter={4}
      path={path}
      groups={groupsFor(me?.rights ?? [])}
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
