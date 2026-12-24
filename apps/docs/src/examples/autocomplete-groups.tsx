"use client";

import {
  Autocomplete,
  AutocompleteContent,
  AutocompleteGroup,
  AutocompleteGroupLabel,
  AutocompleteInput,
  AutocompleteItem,
  AutocompleteList,
} from "glowyx-ui";
import { ClockIcon, SearchIcon, TrendingUpIcon } from "lucide-react";
import { useState } from "react";

const searches = [
  { label: "Recent", icon: ClockIcon, items: ["linen curtains", "oak shelf"] },
  { label: "Popular", icon: TrendingUpIcon, items: ["reading lamp", "wool rug", "oak table"] },
];

export default function AutocompleteGroups() {
  const [searched, setSearched] = useState("");

  return (
    <form
      className="flex w-full max-w-sm flex-col gap-3"
      onSubmit={(event) => {
        event.preventDefault();
        setSearched(String(new FormData(event.currentTarget).get("search")));
      }}
    >
      <Autocomplete items={searches} name="search" openOnInputClick submitOnItemClick>
        <AutocompleteInput
          aria-label="Search the shop"
          placeholder="Search the shop"
          icon={<SearchIcon />}
          showClear
        />
        <AutocompleteContent>
          <AutocompleteList>
            {({ label, icon: Icon, items }: (typeof searches)[number]) => (
              <AutocompleteGroup key={label} items={items}>
                <AutocompleteGroupLabel>{label}</AutocompleteGroupLabel>
                {items.map((search) => (
                  <AutocompleteItem key={search} value={search}>
                    <Icon aria-hidden="true" className="text-muted-foreground" />
                    {search}
                  </AutocompleteItem>
                ))}
              </AutocompleteGroup>
            )}
          </AutocompleteList>
        </AutocompleteContent>
      </Autocomplete>
      <p role="status" className="min-h-5 text-muted-foreground text-sm">
        {searched && `You searched for “${searched}”.`}
      </p>
    </form>
  );
}
