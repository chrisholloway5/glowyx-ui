"use client";

import { cn } from "cn";
import {
  Autocomplete,
  AutocompleteContent,
  AutocompleteInput,
  AutocompleteItem,
  AutocompleteList,
  Button,
} from "glowyx-ui";
import { SearchIcon } from "lucide-react";
import { type FormEvent, useId, useState } from "react";
import { finder } from "@/content/home";
import { goodsPath, pages } from "@/content/pages";
import { money } from "@/content/words";
import { type Entry, findIn } from "@/lib/find";
import { pricesOf } from "@/lib/prices";
import { useCountry } from "@/lib/use-country";
import { useEntries } from "@/lib/use-entries";
import { useLook } from "@/lib/use-look";

/** So many show below the field. The button leads to all of them. */
const most = 6;

/** The search. It answers while somebody types; without scripts it is a form that opens the list. */
export function Finder({ className }: { className?: string }) {
  const { go, look } = useLook();
  const { country } = useCountry();
  const { entries, status, load } = useEntries();
  const [query, setQuery] = useState("");
  const id = useId();
  const typed = query.trim();
  const found = entries && typed ? findIn(entries, typed) : [];

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    look(typed);
  };

  return (
    // biome-ignore lint/a11y/useSemanticElements: <search> isn't known to all browsers yet
    <form role="search" action={pages.shelves.href} onSubmit={onSubmit} className={className}>
      <label htmlFor={id} className="mb-2 block font-medium">
        {finder.label}
      </label>
      <div className="flex gap-2 *:min-w-0 *:first:grow">
        <Autocomplete<Entry>
          items={found.slice(0, most)}
          filter={null}
          itemToStringValue={({ name }) => name}
          value={query}
          onValueChange={(next) => {
            setQuery(next);
            // Somebody may have been in the field before the page woke up, which no focus tells of.
            if (status === "idle") load();
          }}
          onItemSelect={({ slug }) => go(`${goodsPath}${slug}`)}
        >
          <AutocompleteInput
            id={id}
            name="q"
            size="lg"
            type="search"
            enterKeyHint="search"
            autoComplete="off"
            placeholder={finder.placeholder}
            icon={<SearchIcon />}
            showClear
            clearLabel={finder.clear}
            loading={status === "loading" && typed !== ""}
            statusLabel={finder.found}
            onFocus={load}
          />
          <AutocompleteContent>
            <AutocompleteList>
              {(entry: Entry) => (
                <AutocompleteItem key={entry.slug} value={entry} className="gap-3">
                  {/* biome-ignore lint/performance/noImgElement: a drawing of a few kilobytes */}
                  <img
                    src={entry.picture}
                    alt=""
                    width={40}
                    height={50}
                    className="h-12.5 w-10 shrink-0 rounded-sm"
                  />
                  <span className="min-w-0 grow wrap-anywhere">{entry.name}</span>
                  <span className="shrink-0 tabular-nums">
                    {money(pricesOf(entry, country.currency).price, country.currency)}
                  </span>
                </AutocompleteItem>
              )}
            </AutocompleteList>
          </AutocompleteContent>
        </Autocomplete>
        <Button type="submit" size="lg" className="shrink-0">
          {finder.button}
        </Button>
      </div>
      <p role="status" className={cn("mt-2 min-h-6 text-sm", !typed && "invisible")}>
        {typed && status === "failed" && finder.failed}
        {typed && status === "ready" && found.length === 0 && finder.none(typed)}
      </p>
    </form>
  );
}
