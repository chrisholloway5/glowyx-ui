"use client";

import { Fragment, type ReactNode, useMemo, useState } from "react";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import { countryName, currencyName, sortByName } from "../../lib/region-data.js";
import { type RegionKind, type RegionSearch, regionSearch } from "../../lib/region-search.js";
import {
  ComboboxEmpty,
  ComboboxGroup,
  ComboboxGroupLabel,
  ComboboxItem,
  ComboboxList,
  type ComboboxProps,
  ComboboxSeparator,
} from "./combobox.js";

export interface UseRegionListOptions<Code extends string> {
  kind: RegionKind;
  codes: readonly Code[];
  exclude?: readonly Code[] | undefined;
  /** Those on top of the list. They stand in their place below too. */
  first?: readonly Code[] | undefined;
  /** Names in place of the browser's. */
  names?: Readonly<Partial<Record<Code, string>>> | undefined;
  locale?: Intl.LocalesArgument | undefined;
}

export interface RegionGroup<Code> {
  value: "first" | "all";
  items: readonly Code[];
}

type Changes = {
  [Prop in "onInputValueChange" | "onOpenChange" | "onOpenChangeComplete"]: NonNullable<
    ComboboxProps<unknown>[Prop]
  >;
};

export interface RegionListState<Code extends string> extends RegionSearch<Code> {
  nameOf: (code: Code) => string;
  /** All of them by name. */
  sorted: readonly Code[];
  /** Those on top that are in the list. */
  first: readonly Code[];
  /** For the Combobox around the list. */
  root: Changes & { items: RegionGroup<Code>[]; filter: null };
}

/** The names, the order and the search that Country Select, Currency Select and Phone Input share. */
export function useRegionList<Code extends string>({
  kind,
  codes,
  exclude = [],
  first = [],
  names,
  locale: ownLocale,
}: UseRegionListOptions<Code>): RegionListState<Code> {
  // On a server and in the first render English, then the visitor's language: both draw the same.
  const locale = useFormatLocale(ownLocale);
  // By what is in them: a list that is written in the render is another one each time, and sorting
  // 250 names takes a while.
  const parts = JSON.stringify([codes, exclude, first, names, String(locale)]);
  // biome-ignore lint/correctness/useExhaustiveDependencies: parts holds all of them
  const known = useMemo(() => {
    const nameOf = (code: Code) =>
      names?.[code] ?? (kind === "country" ? countryName : currencyName)(code, locale);
    const sorted = sortByName(
      codes.filter((code) => !exclude.includes(code)),
      locale,
      { names },
    );
    return {
      nameOf,
      sorted,
      first: [...new Set(first)].filter((code) => sorted.includes(code)),
      ...regionSearch(kind, sorted, nameOf),
    };
    // eslint-disable-next-line -- what it depends on is chosen on purpose
  }, [kind, parts]);

  /** What was typed since the list opened. */
  const [query, setQuery] = useState("");
  const groups = useMemo((): RegionGroup<Code>[] => {
    const items = known.search(query);
    if (items.length === 0) return [];
    const all: RegionGroup<Code> = { value: "all", items };
    return query || known.first.length === 0
      ? [all]
      : [{ value: "first", items: known.first }, all];
  }, [known, query]);

  const root: RegionListState<Code>["root"] = {
    items: groups,
    // The list is searched already.
    filter: null,
    onInputValueChange: (text, details) => {
      if (details.reason === "input-change") setQuery(text.trim());
    },
    onOpenChange: (open, details) => {
      if (open && details.reason !== "input-change") setQuery("");
    },
    // Not before: the list would change while it fades out.
    onOpenChangeComplete: (open) => {
      if (!open) setQuery("");
    },
  };

  return { ...known, root };
}

export interface RegionListProps<Code extends string> {
  nameOf: (code: Code) => string;
  /** The name of the group on top. */
  suggestedLabel: string;
  emptyLabel: string;
  /** Whether screen readers read the code too. Default `false`. */
  readCode?: boolean | undefined;
  /** What stands before the name in place of the code. */
  renderMark?: ((code: Code) => ReactNode) | undefined;
  /** What stands at the end of each row. */
  renderEnd?: ((code: Code) => ReactNode) | undefined;
}

/** The rows, for a ComboboxContent. */
export function RegionList<Code extends string>({
  nameOf,
  suggestedLabel,
  emptyLabel,
  readCode = false,
  renderMark,
  renderEnd,
}: RegionListProps<Code>) {
  const row = (code: Code) => (
    <ComboboxItem key={code} value={code}>
      {renderMark ? (
        <span aria-hidden="true" data-slot="region-mark" className="flex shrink-0 items-center">
          {renderMark(code)}
        </span>
      ) : (
        <RegionCode hidden={!readCode}>{code}</RegionCode>
      )}
      <span data-slot="region-name">{nameOf(code)}</span>
      {renderEnd?.(code)}
    </ComboboxItem>
  );
  return (
    <>
      <ComboboxEmpty>{emptyLabel}</ComboboxEmpty>
      <ComboboxList>
        {(group: RegionGroup<Code>) =>
          group.value === "first" ? (
            <Fragment key="first">
              <ComboboxGroup>
                <ComboboxGroupLabel>{suggestedLabel}</ComboboxGroupLabel>
                {group.items.map(row)}
              </ComboboxGroup>
              <ComboboxSeparator />
            </Fragment>
          ) : (
            <Fragment key="all">{group.items.map(row)}</Fragment>
          )
        }
      </ComboboxList>
    </>
  );
}

/** A code in a small box, as wide for each country. */
export function RegionCode({ hidden, children }: { hidden: boolean; children: string }) {
  return (
    <span
      aria-hidden={hidden || undefined}
      data-slot="region-code"
      className="inline-flex h-5 min-w-7 shrink-0 items-center justify-center rounded-(--glowyx-radius-mark,min(calc(var(--radius)/3),0.375rem)) border border-border bg-muted px-1 font-medium font-mono text-[0.6875rem] text-muted-foreground leading-none"
    >
      {children}
    </span>
  );
}
