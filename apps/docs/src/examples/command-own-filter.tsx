"use client";

import {
  Command,
  CommandEmpty,
  CommandInput,
  CommandItem,
  CommandItemText,
  CommandList,
} from "glowyx-ui";

const currencies = [
  { value: "CHF", label: "Swiss franc" },
  { value: "CZK", label: "Czech koruna" },
  { value: "DKK", label: "Danish krone" },
  { value: "EUR", label: "Euro" },
  { value: "GBP", label: "British pound" },
  { value: "NOK", label: "Norwegian krone" },
  { value: "SEK", label: "Swedish krona" },
];

type Currency = (typeof currencies)[number];

/** Only what begins with the letters typed, in the order of the list. */
const begins = ({ value, label }: Currency, query: string) =>
  [value, label].some((text) => text.toLowerCase().startsWith(query.toLowerCase()));

export default function CommandOwnFilter() {
  return (
    <Command
      variant="outline"
      className="max-w-md"
      label="Currencies"
      items={currencies}
      filter={begins}
    >
      <CommandInput icon={null} placeholder="A code or a name, such as DKK" />
      <CommandList<Currency>>
        {(currency) => (
          <CommandItem>
            <span className="w-10 shrink-0 font-mono text-muted-foreground text-xs">
              {currency.value}
            </span>
            <CommandItemText />
          </CommandItem>
        )}
      </CommandList>
      <CommandEmpty>{(query) => `No currency begins with “${query}”.`}</CommandEmpty>
    </Command>
  );
}
