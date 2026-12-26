"use client";

import {
  EmptyState,
  EmptyStateActions,
  EmptyStateDescription,
  EmptyStateTitle,
  useDocumentTitle,
} from "glowyx-ui";
import { useSearchParams } from "next/navigation";
import { pages, site } from "@/content/site";
import { useChat } from "@/lib/chats";
import { ChatWaiting } from "./chat-waiting";
import { DeskBar } from "./desk-bar";
import { LinkButton } from "./link-button";
import { loadRest, Talk } from "./talk";

export { loadRest };

/** The conversation that the address names. */
export function ChatView() {
  const id = useSearchParams().get("c");
  const chat = useChat(id);
  const title = chat === null ? "No conversation here" : chat?.title;
  useDocumentTitle(title ? `${title} | ${site.name}` : null);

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
            <LinkButton href={pages.start.href}>{pages.start.title}</LinkButton>
            <LinkButton variant="outline" href={pages.chats.href}>
              {pages.chats.title}
            </LinkButton>
          </EmptyStateActions>
        </EmptyState>
      </div>
    </main>
  );
}
