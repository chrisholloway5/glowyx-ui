"use client";

import {
  ConversationList,
  ConversationListGroup,
  ConversationListSearch,
  NavList,
  NavListIcon,
  NavListItem,
  NavListLink,
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  ThemeMenu,
  useConversationGroups,
  useTheme,
} from "glowyx-ui";
import { FileText, LibraryBig, Plus, Settings2 } from "lucide-react";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { addressOf, pages } from "@/content/site";
import { useHeads } from "@/lib/chats";
import type { Head } from "@/lib/types";
import { useFind } from "@/lib/use-find";
import { Brand } from "./brand";
import { ChatRow } from "./chat-row";
import { LinkButton } from "./link-button";

/** So many stand here. The others are on the page with all of them. */
const LAST = 40;

const menu = [
  { page: pages.chats, icon: <LibraryBig /> },
  { page: pages.files, icon: <FileText /> },
  { page: pages.settings, icon: <Settings2 /> },
];

/** All that is beside the sheet: a new conversation, the last ones, and the other pages. */
export function AppSidebar() {
  const path = addressOf(usePathname());
  return (
    <Sidebar
      label="Conversations and pages"
      variant="inset"
      width="17.5rem"
      drawerBelow="lg"
      className="print:hidden [&_[data-slot=sidebar-panel]]:bg-desk"
    >
      <SidebarHeader className="gap-3">
        <a
          href={pages.start.href}
          className="flex min-h-10 w-fit max-w-full items-center rounded-md px-1.5 focus-visible:outline-2 focus-visible:outline-ring"
        >
          <Brand />
        </a>
        <LinkButton href={pages.start.href} className="w-full">
          <Plus aria-hidden="true" />
          {pages.start.title}
        </LinkButton>
      </SidebarHeader>
      <SidebarContent>
        {/* Which one is open stands in the address, and only a browser knows that. */}
        <Suspense>
          <LastChats />
        </Suspense>
      </SidebarContent>
      <SidebarFooter>
        <NavList label="Pages" size="sm" path={path}>
          {menu.map(({ page, icon }) => (
            <NavListItem key={page.href}>
              <NavListLink href={page.href}>
                <NavListIcon>{icon}</NavListIcon>
                {page.title}
              </NavListLink>
            </NavListItem>
          ))}
        </NavList>
        <div className="flex items-center justify-between ps-2 text-[0.8125rem]">
          <a
            href={pages.privacy.href}
            className="rounded-sm underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring"
          >
            {pages.privacy.title}
          </a>
          <span className="noscript:hidden">
            <ThemeChoice />
          </span>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}

function ThemeChoice() {
  const { mode, setMode } = useTheme();
  return <ThemeMenu size="sm" value={mode} onValueChange={(next) => setMode(next)} />;
}

function LastChats() {
  const { heads, ready } = useHeads();
  const open = useSearchParams().get("c");
  const [query, setQuery] = useState("");
  const hits = useFind(query);
  const samples = heads.filter((head) => head.sample);
  const groups = useConversationGroups(heads.filter((head) => !head.sample).slice(0, LAST), {
    getDate: (head: Head) => head.changed,
    isPinned: (head: Head) => head.pinned ?? false,
  });
  const row = (head: Head) => (
    <ChatRow
      key={head.id}
      head={head}
      isOpen={head.id === open}
      pinned={head.pinned && head.sample}
    />
  );

  return (
    <ConversationList
      label="Conversations"
      value={open}
      loading={!ready}
      className="noscript:hidden"
      labels={{
        empty: "No conversations yet",
        noResults: (words) => `No conversation has “${words}”`,
        results: (count) => (count === 1 ? "1 conversation" : `${count} conversations`),
        loading: "Loading the conversations",
      }}
    >
      <ConversationListSearch label="Search conversations" value={query} onValueChange={setQuery} />
      {hits ? (
        <ConversationListGroup label="Found">
          {hits.map(({ chat }) => row(chat))}
        </ConversationListGroup>
      ) : (
        <>
          {groups.map((group) => (
            <ConversationListGroup key={group.key} label={group.label}>
              {group.items.map(row)}
            </ConversationListGroup>
          ))}
          <ConversationListGroup label="Samples, made up">{samples.map(row)}</ConversationListGroup>
        </>
      )}
    </ConversationList>
  );
}
