"use client";

import { EmptyState, EmptyStateDescription, EmptyStateTitle, SearchField } from "glowyx-ui";
import { useEffect, useRef, useState } from "react";
import { chatHref } from "@/content/site";
import type { RegisterEntry } from "@/lib/entries";
import { findIn } from "@/lib/find";
import { paint } from "@/lib/paint";
import type { Chat } from "@/lib/types";
import { FollowLink } from "./follow-link";
import { Marks } from "./marks";

interface RegisterProps {
  chat: Chat;
  entries: readonly RegisterEntry[];
  current: string | null;
  onGo: (id: string) => void;
}

/**
 * The conversation with all its answers closed: every question as a card in one pile, with the first sentence of its
 * answer. One press opens the conversation at that place.
 */
export function Register({ chat, entries, current, onGo }: RegisterProps) {
  const [query, setQuery] = useState("");
  const here = useRef<HTMLAnchorElement>(null);
  const places = query.trim() ? findIn([{ ...chat, title: "" }], query)[0]?.places : undefined;
  const hits = new Set(places?.map(({ question }) => question));
  const shown = query.trim() ? entries.filter(({ id }) => hits.has(id)) : entries;

  useEffect(() => {
    here.current?.focus({ preventScroll: true });
    here.current?.scrollIntoView({ block: "center" });
  }, []);

  return (
    <section
      aria-label="Register of this conversation"
      className="absolute inset-0 z-3 flex flex-col overflow-y-auto overscroll-contain rounded-t-2xl bg-background print:hidden"
    >
      <div className="sticky top-0 z-1 bg-background px-4 py-3 @lg/talk:px-8">
        <SearchField
          aria-label="Find a question or a word of an answer"
          placeholder="Find a question or a word of an answer"
          value={query}
          onValueChange={setQuery}
          resultText={`${shown.length} of ${entries.length} questions`}
          className="max-w-xl"
        />
      </div>
      {shown.length === 0 && (
        <EmptyState className="px-4">
          <EmptyStateTitle>Nothing here has “{query.trim()}”</EmptyStateTitle>
          <EmptyStateDescription>
            The register looks through this conversation alone. All others are searched beside it.
          </EmptyStateDescription>
        </EmptyState>
      )}
      <ol className="flex list-none flex-col px-0 pt-2 pb-8 @lg/talk:px-4">
        {shown.map(({ id, number, question, gist, marks }) => {
          const isCurrent = id === current;
          return (
            <li key={id} style={paint(number - 1)} className="group/card isolate not-last:-mb-5">
              <FollowLink
                ref={isCurrent ? here : undefined}
                href={chatHref(chat.id, id)}
                aria-current={isCurrent ? "true" : undefined}
                onFollow={() => onGo(id)}
                className="group flex scroll-mt-20 gap-4 rounded-t-xl bg-(--paint) px-4 pt-3 pb-8 text-ink outline-none group-last/card:rounded-b-xl group-last/card:pb-4 transition-transform duration-200 ease-out hover:-translate-y-1 focus-visible:-translate-y-1 motion-reduce:transition-none @lg/talk:px-5 forced-colors:border"
              >
                <span className="w-7 shrink-0 font-extrabold font-heading text-xl tabular-nums leading-tight">
                  {number}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="line-clamp-2 font-bold font-heading text-base leading-snug group-focus-visible:underline group-focus-visible:decoration-2 group-focus-visible:underline-offset-4 @lg/talk:text-lg">
                    {question}
                    {isCurrent && (
                      <span className="font-normal font-sans text-sm"> (you are here)</span>
                    )}
                  </span>
                  {gist && <span className="mt-1 line-clamp-2 max-w-prose text-sm">{gist}</span>}
                  <span className="mt-1.5 block empty:hidden">
                    <Marks marks={marks} showsWords />
                  </span>
                </span>
              </FollowLink>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
