"use client";

import {
  Badge,
  Button,
  EmptyState,
  EmptyStateActions,
  EmptyStateDescription,
  EmptyStateTitle,
  IconButton,
  Input,
  Menu,
  MenuContent,
  MenuItem,
  MenuTrigger,
  RelativeTime,
  SearchField,
  SearchHighlight,
  Skeleton,
} from "glowyx-ui";
import { Ellipsis, Pencil, Pin } from "lucide-react";
import { type FormEvent, useRef, useState } from "react";
import { chatHref, pages } from "@/content/site";
import { bringSamples, rename, useHeads } from "@/lib/chats";
import type { Hit } from "@/lib/find";
import { paint } from "@/lib/paint";
import type { Head } from "@/lib/types";
import { useFind } from "@/lib/use-find";
import { ChatActions } from "./chat-actions";
import { LinkButton } from "./link-button";

/** So many places of one conversation are shown. The others are counted. */
const PLACES = 3;

const some = (count: number, one: string) => `${count} ${count === 1 ? one : `${one}s`}`;

/** Every conversation of this browser as a card in a pile, and a search that goes down to the sentence. */
export function AllChats() {
  const { heads, ready } = useHeads();
  const [query, setQuery] = useState("");
  const hits = useFind(query);
  const rows: { head: Head; hit?: Hit }[] = hits
    ? hits.map((hit) => ({ head: hit.chat, hit }))
    : heads.map((head) => ({ head }));
  const found = hits?.reduce((sum, { places }) => sum + places.length, 0) ?? 0;
  const said = hits
    ? `${some(found, "place")} in ${some(rows.length, "conversation")}`
    : some(heads.length, "conversation");

  return (
    <>
      <SearchField
        aria-label="Search every word of all conversations"
        placeholder="Search every word"
        value={query}
        onValueChange={setQuery}
        resultText={said}
        size="lg"
        className="max-w-xl print:hidden"
      />
      <p className="mt-3 text-muted-foreground text-sm">{ready ? said : "Looking them up"}</p>
      {!ready && (
        <div aria-hidden="true" className="mt-5 grid gap-3">
          {[1, 2, 3, 4].map((key) => (
            <Skeleton key={key} className="h-16 rounded-xl" />
          ))}
        </div>
      )}
      {ready && rows.length === 0 && (hits ? <NothingFound query={query} /> : <None />)}
      <ul className="-mx-4 mt-5 flex list-none flex-col p-0 sm:mx-0">
        {rows.map(({ head, hit }, place) => (
          <Row key={head.id} head={head} hit={hit} query={query} place={place} />
        ))}
      </ul>
    </>
  );
}

function None() {
  return (
    <EmptyState className="py-16">
      <EmptyStateTitle>No conversations yet</EmptyStateTitle>
      <EmptyStateDescription>The first question begins one.</EmptyStateDescription>
      <EmptyStateActions>
        <LinkButton href={pages.start.href}>{pages.start.title}</LinkButton>
        <Button variant="outline" onClick={() => void bringSamples()}>
          Bring the samples back
        </Button>
      </EmptyStateActions>
    </EmptyState>
  );
}

function NothingFound({ query }: { query: string }) {
  return (
    <EmptyState className="py-16">
      <EmptyStateTitle>No conversation has “{query.trim()}”</EmptyStateTitle>
      <EmptyStateDescription>
        All words have to stand in one question and its answer. Try fewer of them.
      </EmptyStateDescription>
    </EmptyState>
  );
}

interface RowProps {
  head: Head;
  hit: Hit | undefined;
  query: string;
  place: number;
}

function Row({ head, hit, query, place }: RowProps) {
  const [isNaming, setNaming] = useState(false);
  const menu = useRef<HTMLButtonElement>(null);
  const places = hit?.places ?? [];

  const save = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const title = String(new FormData(event.currentTarget).get("title") ?? "").trim();
    if (title && title !== head.title) void rename(head.id, title);
    setNaming(false);
    menu.current?.focus();
  };

  return (
    <li
      style={paint(place)}
      className="-mb-5 flex items-start gap-2 rounded-t-xl bg-(--paint) px-4 pt-3.5 pb-9 text-ink last:mb-0 last:rounded-b-xl last:pb-4 sm:px-5 forced-colors:border"
    >
      <div className="min-w-0 flex-1">
        {isNaming ? (
          <form onSubmit={save} className="mb-2 flex max-w-xl flex-wrap gap-2">
            <Input
              name="title"
              aria-label={`New title for ${head.title}`}
              defaultValue={head.title}
              maxLength={80}
              autoFocus
              onFocus={(event) => event.currentTarget.select()}
              onKeyDown={(event) => {
                if (event.key !== "Escape") return;
                setNaming(false);
                menu.current?.focus();
              }}
              className="min-w-40 flex-1 bg-background text-foreground"
            />
            <Button type="submit">Save</Button>
          </form>
        ) : (
          <h2 className="wrap-break-word font-extrabold font-heading text-lg leading-snug">
            <a
              href={chatHref(head.id)}
              className="rounded-sm underline-offset-4 outline-none hover:underline focus-visible:underline focus-visible:decoration-2"
            >
              <SearchHighlight query={query} variant="underline">
                {head.title}
              </SearchHighlight>
            </a>
          </h2>
        )}
        <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
          {head.pinned && (
            <span className="inline-flex items-center gap-1">
              <Pin aria-hidden="true" className="size-3.5" /> Pinned
            </span>
          )}
          <RelativeTime value={head.changed} />
          <span>{some(head.questions, "question")}</span>
          {head.sample && (
            <Badge variant="outline" className="border-current text-ink">
              Sample
            </Badge>
          )}
        </p>
        {places.length > 0 && (
          <ul className="mt-2 grid max-w-3xl list-none gap-2 p-0">
            {places.slice(0, PLACES).map(({ question, text, inAnswer }) => (
              <li key={question}>
                <a
                  href={chatHref(head.id, question)}
                  className="block rounded-md bg-background px-3 py-2 text-foreground text-sm leading-relaxed outline-ring focus-visible:outline-2 focus-visible:outline-offset-2"
                >
                  <span className="font-semibold">{inAnswer ? "Answer: " : "Question: "}</span>
                  <SearchHighlight query={query} excerpt={170}>
                    {text}
                  </SearchHighlight>
                </a>
              </li>
            ))}
            {places.length > PLACES && (
              <li className="px-3 text-sm">
                and {some(places.length - PLACES, "place")} more in this conversation
              </li>
            )}
          </ul>
        )}
      </div>
      <Menu>
        <MenuTrigger
          render={
            <IconButton
              ref={menu}
              size="sm"
              label={`What to do with ${head.title}`}
              className="-me-2 text-ink hover:bg-ink/10 print:hidden"
            >
              <Ellipsis />
            </IconButton>
          }
        />
        <MenuContent align="end" finalFocus={isNaming ? false : undefined}>
          <MenuItem onClick={() => setNaming(true)}>
            <Pencil />
            Rename
          </MenuItem>
          <ChatActions head={head} />
        </MenuContent>
      </Menu>
    </li>
  );
}
