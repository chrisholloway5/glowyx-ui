"use client";

import {
  Button,
  CommandEmpty,
  CommandFooter,
  CommandInput,
  CommandItem,
  CommandList,
  CommandPalette,
  CommandPaletteContent,
  Link,
  SearchHighlight,
} from "glowyx-ui";
import { ArrowRightIcon } from "lucide-react";
import { useDeferredValue, useEffect, useMemo, useState } from "react";
import type { labels as ourLabels, SearchEntry } from "./site-header-docs-data";
import { findPages } from "./site-header-docs-find";

/** The files that have been fetched stay until the page is left. */
const fetched = new Map<string, Promise<readonly SearchEntry[]>>();

function entriesAt(address: string) {
  const known = fetched.get(address);
  if (known) return known;
  const entries = fetch(address).then((answer) => {
    if (!answer.ok) throw new Error(`${address}: ${answer.status}`);
    return answer.json() as Promise<readonly SearchEntry[]>;
  });
  fetched.set(address, entries);
  // The next try asks anew.
  entries.catch(() => fetched.delete(address));
  return entries;
}

/** The entries of a version, once they are there. */
function useEntries(index: string | readonly SearchEntry[], isOpen: boolean) {
  const [answer, setAnswer] = useState<{ from: string; entries?: readonly SearchEntry[] }>();
  const [tries, setTries] = useState(0);
  // biome-ignore lint/correctness/useExhaustiveDependencies: each try asks anew
  useEffect(() => {
    if (!isOpen || typeof index !== "string") return;
    let isPast = false;
    const settle = (entries?: readonly SearchEntry[]) => {
      if (!isPast) setAnswer(entries ? { from: index, entries } : { from: index });
    };
    entriesAt(index).then(settle, () => settle());
    return () => {
      isPast = true;
    };
  }, [index, isOpen, tries]);
  const own = answer?.from === index ? answer : undefined;
  return {
    entries: typeof index === "string" ? own?.entries : index,
    hasFailed: typeof index === "string" && own !== undefined && !own.entries,
    retry: () => {
      setAnswer(undefined);
      setTries((count) => count + 1);
    },
  };
}

export interface DocsPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  index: string | readonly SearchEntry[];
  results: string | null;
  labels: typeof ourLabels;
}

const none: readonly SearchEntry[] = [];

/** What opens over the page. It is a file of its own, which comes when somebody is about to search. */
export function DocsPalette({ open, onOpenChange, index, results, labels }: DocsPaletteProps) {
  const [query, setQuery] = useState("");
  const { entries, hasFailed, retry } = useEntries(index, open);
  const asked = useDeferredValue(query);
  const { found, isGuess } = useMemo(() => findPages(entries ?? none, asked), [entries, asked]);
  const words = query.trim();
  return (
    <CommandPalette open={open} onOpenChange={onOpenChange} hotkey={null}>
      <CommandPaletteContent
        title={labels.search}
        closeLabel={labels.close}
        items={found}
        itemToStringLabel={({ title, heading }) => (heading ? `${title}: ${heading}` : title)}
        filter={null}
        loading={!entries && !hasFailed}
        error={
          hasFailed && (
            <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
              {labels.failed}
              <Button variant="outline" size="sm" onClick={retry}>
                {labels.retry}
              </Button>
            </span>
          )
        }
        labels={{ loading: labels.searching, results: (shown) => labels.found(shown) }}
        query={query}
        onQueryChange={setQuery}
      >
        <CommandInput placeholder={labels.searchHint} />
        {isGuess && (
          <p className="border-border border-b px-3.5 py-2 text-muted-foreground text-sm">
            {labels.guessed(asked.trim())}
          </p>
        )}
        <CommandList>
          {({ title, heading, href, trail, text }: SearchEntry) => (
            <CommandItem render={<a href={href} />} className="items-start">
              <span className="min-w-0 grow wrap-anywhere">
                <span className="block font-medium">
                  <SearchHighlight query={asked}>{heading ?? title}</SearchHighlight>
                </span>
                {(heading || trail) && (
                  <span className="block text-muted-foreground text-xs/5">
                    {[trail, heading && title].filter(Boolean).join(", ")}
                  </span>
                )}
                {text && (
                  <span className="line-clamp-2 text-muted-foreground text-sm/5">
                    <SearchHighlight query={asked} excerpt={120}>
                      {text}
                    </SearchHighlight>
                  </span>
                )}
              </span>
            </CommandItem>
          )}
        </CommandList>
        <CommandEmpty>{labels.nothing(words)}</CommandEmpty>
        {results && words && (
          <CommandFooter>
            <Link
              href={`${results}${results.includes("?") ? "&" : "?"}q=${encodeURIComponent(words)}`}
              standalone
              variant="quiet"
              icon={<ArrowRightIcon className="rtl:-scale-x-100" />}
            >
              {labels.allResults(words)}
            </Link>
          </CommandFooter>
        )}
      </CommandPaletteContent>
    </CommandPalette>
  );
}
