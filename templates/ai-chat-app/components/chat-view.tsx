"use client";

import {
  Button,
  EmptyState,
  EmptyStateActions,
  EmptyStateDescription,
  EmptyStateTitle,
  Skeleton,
  useDocumentTitle,
} from "glowyx-ui";
import { useSearchParams } from "next/navigation";
import { pages, site } from "@/content/site";
import { useChat } from "@/lib/chats";
import { paint } from "@/lib/paint";
import { DeskBar } from "./desk-bar";
import { Talk } from "./talk";

/** The conversation that the address names. */
export function ChatView() {
  const id = useSearchParams().get("c");
  const chat = useChat(id);
  useDocumentTitle(chat ? `${chat.title} | ${site.name}` : null);

  if (chat === undefined) return <ChatWaiting />;
  if (chat) return <Talk key={chat.id} chat={chat} />;
  return (
    <main id="main" className="mx-auto flex w-full max-w-5xl flex-1 flex-col lg:pe-4">
      <DeskBar size="line" title="No conversation here" />
      <div className="flex-1 rounded-t-2xl bg-background px-4 py-16">
        <EmptyState>
          <EmptyStateTitle>
            {id ? "This conversation isn't in this browser" : "This address names no conversation"}
          </EmptyStateTitle>
          <EmptyStateDescription>
            Conversations stay in the browser in which they were begun. This one may be in another
            browser, or somebody has deleted it.
          </EmptyStateDescription>
          <EmptyStateActions>
            <Button nativeButton={false} render={<a href={pages.start.href} />}>
              {pages.start.title}
            </Button>
            <Button variant="outline" nativeButton={false} render={<a href={pages.chats.href} />}>
              {pages.chats.title}
            </Button>
          </EmptyStateActions>
        </EmptyState>
      </div>
    </main>
  );
}

/** Stands there until the browser has looked the conversation up. */
export function ChatWaiting() {
  return (
    <main
      id="main"
      className="@container/talk mx-auto flex h-dvh w-full max-w-[80rem] flex-1 flex-col"
    >
      <DeskBar size="line" title={pages.chat.title} />
      <div className="flex min-h-0 flex-1">
        <div aria-busy="true" className="min-w-0 flex-1 overflow-clip rounded-t-2xl bg-background">
          <div style={paint(0)} className="h-18 bg-(--paint)" />
          <div className="grid max-w-3xl gap-3 px-4 py-6 @lg/talk:px-8 @2xl/talk:ps-20">
            <noscript>
              A conversation is kept by your browser, and a script has to fetch it from there.
            </noscript>
            {["w-11/12", "w-full", "w-10/12", "w-7/12"].map((width) => (
              <Skeleton key={width} className={`h-4 ${width}`} />
            ))}
          </div>
        </div>
        <div className="hidden w-12 shrink-0 @2xl/talk:block @min-[60rem]/talk:w-52" />
      </div>
    </main>
  );
}
