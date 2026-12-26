"use client";

import {
  AppShell,
  AppShellBody,
  AppShellHeader,
  AppShellMain,
  Button,
  DateSettingsProvider,
  NavList,
  NavListBadge,
  NavListIcon,
  NavListItem,
  NavListLink,
  RouteAnnouncer,
  ShortcutKeys,
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarTrigger,
  Toaster,
  useHotkey,
} from "glowyx-ui";
import {
  Boxes,
  ChartNoAxesColumn,
  History,
  Inbox,
  Package,
  Search,
  Settings2,
  UsersRound,
} from "lucide-react";
import dynamic from "next/dynamic";
import { usePathname, useRouter } from "next/navigation";
import { type ReactNode, useState } from "react";
import { pageKeys } from "@/content/keys";
import { addressOf, pages, site } from "@/content/site";
import { undoLast } from "@/lib/act";
import { orderViews } from "@/lib/orders";
import type { Right } from "@/lib/rights";
import { getPiles } from "@/lib/server";
import { useAnswer } from "@/lib/use-answer";
import { useMe } from "@/lib/use-me";
import { useSettings } from "@/lib/use-settings";
import { AccountMenu } from "./account-menu";
import { Brand } from "./brand";
import { numberText } from "./money";
import { SampleMenu } from "./sample-menu";

/** What opens now and then comes after the page, or when somebody asks for it. */
const FindAnything = dynamic(() => import("./find-anything").then((file) => file.FindAnything));
const Dialogs = dynamic(() => import("./dialogs").then((file) => file.Dialogs), { ssr: false });
const KeysHelp = dynamic(() => import("./keys-help").then((file) => file.KeysHelp));

const menu: { page: (typeof pages)[keyof typeof pages]; icon: ReactNode; right: Right }[] = [
  { page: pages.orders, icon: <Package />, right: "orders" },
  { page: pages.customers, icon: <UsersRound />, right: "customers" },
  { page: pages.products, icon: <Boxes />, right: "products" },
  { page: pages.report, icon: <ChartNoAxesColumn />, right: "report" },
];

const waiting = orderViews.filter(({ id }) => id !== "all" && id !== "late");

/** How many orders wait for somebody, beside their name in the menu. */
function WaitingBadge() {
  const { data } = useAnswer("piles:menu", (signal) => getPiles(waiting, signal));
  const count = data?.reduce((sum, pile) => sum + pile.count, 0);
  return count ? (
    <NavListBadge
      variant="outline"
      locale={site.locale}
      value={count}
      label={`${numberText(count)} wait for somebody`}
    />
  ) : null;
}

/** The frame round every page: the menu, the search, who is there, and the keys that work everywhere. */
export function Shell({ children }: { children: ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const me = useMe();
  const { letters } = useSettings();
  const [finding, setFinding] = useState<boolean>();
  const [helping, setHelping] = useState<boolean>();

  useHotkey("mod+k", () => setFinding((open) => !open), { inDialogs: finding === true });
  useHotkey(letters ? "/" : null, () => setFinding(true));
  useHotkey(letters ? "?" : null, () => setHelping(true));
  useHotkey(letters ? "z" : null, () => void undoLast());

  return (
    <DateSettingsProvider locale={site.locale}>
      {letters &&
        pageKeys.map(({ keys, page }) => (
          <PageKey
            key={keys}
            keys={keys}
            onPress={() => router.push(page.href.slice(addressOf("").length) || "/")}
          />
        ))}
      <AppShell headerHeight={12} regionKey="f6" saveAs="panel">
        <AppShellHeader className="gap-2 border-border border-b px-4">
          <SidebarTrigger size="sm" />
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setFinding(true)}
            className="min-w-0 flex-1 justify-start gap-2 font-normal text-muted-foreground"
          >
            <Search aria-hidden="true" className="size-4 shrink-0" />
            <span className="truncate">
              Find anything<span className="max-sm:hidden">: a number, a name, a page</span>
            </span>
            <ShortcutKeys keys="mod+k" className="ms-auto max-sm:hidden" />
          </Button>
          <AccountMenu onKeys={() => setHelping(true)} />
        </AppShellHeader>
        <AppShellBody>
          <Sidebar label="Panel" width="13.5rem" folds="icons" drawerBelow="lg">
            <SidebarHeader>
              <a
                href={pages.start.href}
                className="flex min-h-8 items-center gap-2 rounded-sm px-1.5 focus-visible:outline-2 focus-visible:outline-ring group-data-folded/sidebar:[&>span]:hidden"
              >
                <Brand />
              </a>
            </SidebarHeader>
            <SidebarContent>
              <NavList label="Pages" size="sm" path={addressOf(path)}>
                <NavListItem>
                  <NavListLink href={pages.start.href} match="exact">
                    <NavListIcon>
                      <Inbox />
                    </NavListIcon>
                    {pages.start.title}
                  </NavListLink>
                </NavListItem>
                {menu
                  .filter(({ right }) => me.may(right))
                  .map(({ page, icon }) => (
                    <NavListItem key={page.href}>
                      <NavListLink href={page.href}>
                        <NavListIcon>{icon}</NavListIcon>
                        {page.title}
                        {page === pages.orders && <WaitingBadge />}
                      </NavListLink>
                    </NavListItem>
                  ))}
                <NavListItem className="mt-3 border-border border-t pt-3">
                  <NavListLink href={pages.changes.href}>
                    <NavListIcon>
                      <History />
                    </NavListIcon>
                    {pages.changes.title}
                  </NavListLink>
                </NavListItem>
                {me.may("settings") && (
                  <NavListItem>
                    <NavListLink href={pages.settings.href}>
                      <NavListIcon>
                        <Settings2 />
                      </NavListIcon>
                      {pages.settings.title}
                    </NavListLink>
                  </NavListItem>
                )}
              </NavList>
            </SidebarContent>
            <SidebarFooter>
              <SampleMenu />
            </SidebarFooter>
          </Sidebar>
          <AppShellMain padding={0} className="flex flex-col">
            {children}
          </AppShellMain>
        </AppShellBody>
      </AppShell>
      {finding !== undefined && (
        <FindAnything open={finding} onOpenChange={setFinding} onKeys={() => setHelping(true)} />
      )}
      {helping !== undefined && <KeysHelp open={helping} onOpenChange={setHelping} />}
      <RouteAnnouncer path={path} />
      {/* Above the bar for what is ticked: a message would lie over its buttons. */}
      <Toaster
        position="bottom-center"
        className="[html:has([data-slot=selection-bar])_&]:bottom-28"
      />
      <Dialogs />
    </DateSettingsProvider>
  );
}

function PageKey({ keys, onPress }: { keys: string; onPress: () => void }) {
  useHotkey(keys, onPress);
  return null;
}
