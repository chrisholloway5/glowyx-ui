"use client";

import { Input, Label } from "glowyx-ui";
import { useDeferredValue, useId, useState } from "react";
import { BlockThumbnail } from "./block-thumbnail";
import { type EntryGroup, findPieces } from "./find-pieces";
import { PartLink, TextLink } from "./prose";

/** From this many pieces on, a filter helps more than it is in the way. */
const FILTER_FROM = 12;

const sum = (groups: readonly EntryGroup[]) =>
  groups.reduce((count, { entries }) => count + entries.length, 0);

/** Every piece of a kind by category, with what each is for, and a filter above them. */
export function OverviewList({
  groups,
  noun,
  previews = false,
}: {
  groups: readonly EntryGroup[];
  /** What the pieces are called: "components". */
  noun: string;
  /** Shows each piece as it is, once it comes into view. */
  previews?: boolean;
}) {
  const inputId = useId();
  const [query, setQuery] = useState("");
  // Typing stays quick with hundreds of pieces: the list follows a moment later.
  const shown = findPieces(groups, useDeferredValue(query));
  const total = sum(groups);
  const count = sum(shown);

  return (
    <div className="flex flex-col gap-14">
      <div className="flex max-w-3xl flex-col gap-6 empty:hidden">
        {total >= FILTER_FROM ? (
          <div className="flex flex-col gap-2">
            <Label htmlFor={inputId}>Filter</Label>
            <Input
              id={inputId}
              type="search"
              autoComplete="off"
              placeholder="A name or a job, such as modal"
              value={query}
              onValueChange={setQuery}
              className="max-w-sm"
            />
            <p role="status" className="text-muted-foreground text-sm">
              {query.trim() ? `${count} of ${total} ${noun}` : ""}
            </p>
          </div>
        ) : null}
        {shown.length > 1 ? (
          <nav aria-label="Categories">
            <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
              {shown.map(({ id, title, entries }) => (
                <li key={id}>
                  <PartLink to={id}>{title}</PartLink>{" "}
                  <span className="text-muted-foreground tabular-nums">{entries.length}</span>
                </li>
              ))}
            </ul>
          </nav>
        ) : null}
      </div>

      {shown.length === 0 ? (
        <p>
          Nothing here fits “{query.trim()}”. Try a shorter word, or{" "}
          <TextLink href="https://github.com/chrisholloway5/glowyx-ui/issues/new/choose">
            ask for it on GitHub
          </TextLink>
          .
        </p>
      ) : null}

      {shown.map(({ id, title, entries }) => (
        <section
          key={id}
          aria-labelledby={id}
          className={`flex flex-col gap-4 ${previews ? "" : "max-w-3xl"}`}
        >
          <h2 id={id} className="font-bold text-2xl tracking-tight">
            {title}
          </h2>
          <ul
            className={
              previews
                ? "grid grid-cols-[repeat(auto-fill,minmax(min(100%,18rem),1fr))] gap-x-6 gap-y-10"
                : "grid gap-x-8 gap-y-5 sm:grid-cols-2"
            }
          >
            {entries.map((entry) => (
              <li key={entry.id} className="flex min-w-0 flex-col items-start gap-1">
                {previews ? <BlockThumbnail id={entry.id} /> : null}
                <TextLink href={entry.href} prefetch={false} className="font-medium">
                  {entry.title}
                </TextLink>
                <p className="text-muted-foreground text-sm">{entry.description}</p>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
