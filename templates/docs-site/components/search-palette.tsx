"use client";

import {
  CommandEmpty,
  CommandInput,
  CommandItem,
  CommandList,
  CommandPalette,
  CommandPaletteContent,
  SearchHighlight,
} from "glowyx-ui";
import { useDeferredValue, useEffect, useMemo, useState } from "react";
import { indexOf, type VersionId } from "@/content/product";
import { words } from "@/content/words";
import { type Entry, search } from "@/lib/search";

/** What has been loaded stays until the page is left. */
const loaded = new Map<VersionId, Promise<Entry[]>>();

function load(version: VersionId): Promise<Entry[]> {
  const known = loaded.get(version);
  if (known) return known;
  const entries = fetch(indexOf(version)).then((answer) => {
    if (!answer.ok) throw new Error(`${answer.status}`);
    return answer.json() as Promise<Entry[]>;
  });
  loaded.set(version, entries);
  // Another try begins anew.
  entries.catch(() => loaded.delete(version));
  return entries;
}

export interface SearchPaletteProps {
  version: VersionId;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** Finds words inside the sheets of a version. The words come with the site, so no server has to answer. */
export default function SearchPalette({ version, open, onOpenChange }: SearchPaletteProps) {
  const [query, setQuery] = useState("");
  const [entries, setEntries] = useState<Entry[]>();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!open) return;
    let isOld = false;
    setFailed(false);
    load(version).then(
      (all) => !isOld && setEntries(all),
      () => !isOld && setFailed(true),
    );
    return () => {
      isOld = true;
    };
  }, [version, open]);

  const asked = useDeferredValue(query);
  const answer = useMemo(() => {
    if (!entries) return { entries: [], words: [], guessed: false };
    // Before anybody types: every sheet, in the order of the handbook.
    if (!asked.trim()) {
      return { entries: entries.filter(({ heading }) => !heading), words: [], guessed: false };
    }
    return search(entries, asked);
  }, [entries, asked]);

  return (
    <CommandPalette open={open} onOpenChange={onOpenChange}>
      <CommandPaletteContent
        title={words.search}
        size="md"
        items={answer.entries}
        itemToStringLabel={({ title, heading }) => (heading ? `${title}: ${heading}` : title)}
        filter={null}
        loading={!entries && !failed}
        error={failed ? words.searchFailed : undefined}
        query={query}
        onQueryChange={setQuery}
      >
        <CommandInput placeholder={words.searchHint} />
        {answer.guessed && answer.entries.length > 0 && (
          <p className="border-b px-3.5 py-2 text-muted-foreground text-sm">
            {words.searchGuessed(answer.words.join(" "))}
          </p>
        )}
        <CommandList>
          {({ title, number, heading, href, text }: Entry) => (
            <CommandItem render={<a href={href} />} className="items-start">
              <span className="w-7 shrink-0 pt-0.5 font-mono text-muted-foreground text-xs">
                {number}
              </span>
              <span className="min-w-0 grow">
                <span className="block font-medium">
                  <SearchHighlight query={answer.words}>{title}</SearchHighlight>
                  {heading && (
                    <>
                      <span className="text-muted-foreground"> / </span>
                      <SearchHighlight query={answer.words}>{heading}</SearchHighlight>
                    </>
                  )}
                </span>
                <span className="line-clamp-2 text-muted-foreground text-xs/5">
                  <SearchHighlight query={answer.words} excerpt={110}>
                    {text}
                  </SearchHighlight>
                </span>
              </span>
            </CommandItem>
          )}
        </CommandList>
        <CommandEmpty>{words.searchEmpty(query.trim())}</CommandEmpty>
      </CommandPaletteContent>
    </CommandPalette>
  );
}
