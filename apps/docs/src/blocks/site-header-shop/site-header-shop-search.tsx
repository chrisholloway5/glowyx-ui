"use client";

import { cn } from "cn";
import {
  Autocomplete,
  AutocompleteContent,
  AutocompleteGroup,
  AutocompleteGroupLabel,
  AutocompleteInput,
  AutocompleteItem,
  AutocompleteList,
  useAsyncOptions,
} from "glowyx-ui";
import { SearchIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import {
  labels as ourLabels,
  type Suggest,
  type Suggestion,
  type SuggestionGroup,
} from "./site-header-shop-data";

/** From this many letters on something comes up. One letter would find half of the shop. */
const FROM = 2;

const ask: Suggest = async (request) =>
  (await import("./site-header-shop-suggest")).suggest(request);

export interface ShopSearchProps {
  /** The page with the results. It gets the words as `?q=`. */
  action: string;
  suggest?: Suggest | undefined;
  labels?: Partial<typeof ourLabels> | undefined;
  className?: string | undefined;
}

/**
 * A form that leads to the page with the results, also without scripts, with suggestions that lead
 * straight to a thing.
 */
export function ShopSearch({
  action,
  suggest = ask,
  labels: ownLabels,
  className,
}: ShopSearchProps) {
  const labels = { ...ourLabels, ...ownLabels };
  const { items, status, query, setQuery, onOpenChange } = useAsyncOptions<SuggestionGroup>({
    load: async (request) => {
      const items = await suggest(request);
      // A server in trouble may answer with a message in place of a list. That counts as no answer.
      if (!Array.isArray(items)) throw new TypeError("The suggestions are not a list");
      return { items };
    },
    minLength: FROM,
    delay: 150,
  });
  const words = query.trim();
  // Always the last one, and the only one where nothing by that name was found.
  const groups =
    words.length >= FROM && status !== "idle"
      ? [
          ...items,
          {
            label: "",
            items: [
              {
                label: labels.allFor(words),
                href: `${action}${action.includes("?") ? "&" : "?"}q=${encodeURIComponent(words)}`,
              },
            ],
          },
        ]
      : [];

  // The header has one for a phone and one for a wide window. When a phone is turned to its side, the
  // list of the one that goes must not stay behind.
  const [open, setOpen] = useState(false);
  const place = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!open) return;
    const look = () => {
      if (place.current?.getClientRects().length === 0) setOpen(false);
    };
    window.addEventListener("resize", look);
    return () => window.removeEventListener("resize", look);
  }, [open]);

  return (
    <search ref={place} className={cn("min-w-0", className)}>
      <form action={action}>
        <Autocomplete
          items={groups}
          filter={null}
          value={query}
          onValueChange={setQuery}
          open={open}
          onOpenChange={(next) => {
            setOpen(next);
            onOpenChange(next);
          }}
          itemToStringValue={(item: Suggestion) => item.label}
        >
          <AutocompleteInput
            name="q"
            aria-label={labels.search}
            placeholder={labels.search}
            enterKeyHint="search"
            size="lg"
            icon={<SearchIcon />}
            loading={status === "loading"}
            showClear
            clearLabel={labels.clear}
            statusLabel={labels.suggestions}
          />
          <AutocompleteContent className="max-h-[min(var(--available-height),30rem)]">
            <AutocompleteList>
              {(group: SuggestionGroup) => (
                <AutocompleteGroup key={group.label} items={group.items}>
                  {group.label && <AutocompleteGroupLabel>{group.label}</AutocompleteGroupLabel>}
                  {group.items.map((item) => (
                    <Offer key={item.href} {...item} />
                  ))}
                </AutocompleteGroup>
              )}
            </AutocompleteList>
          </AutocompleteContent>
        </Autocomplete>
      </form>
    </search>
  );
}

function Offer({ label, href, note, picture }: Suggestion) {
  return (
    <AutocompleteItem
      value={{ label, href }}
      render={<a href={href} />}
      className="min-h-11 text-foreground no-underline"
    >
      {picture && (
        <span className="size-10 shrink-0 overflow-hidden rounded-sm bg-muted">{picture}</span>
      )}
      <span className="min-w-0 flex-1 wrap-anywhere">{label}</span>
      {note && <span className="shrink-0 text-muted-foreground tabular-nums">{note}</span>}
    </AutocompleteItem>
  );
}
