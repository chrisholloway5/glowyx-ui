"use client";

import { CommandPalette, CommandPaletteContent, useDebouncedValue } from "glowyx-ui";
import { useState } from "react";
import { customerHref, orderHref, pages } from "@/content/site";
import { undoLast } from "@/lib/act";
import type { Right } from "@/lib/rights";
import { searchAll } from "@/lib/server";
import { useAnswer } from "@/lib/use-answer";
import { useGo } from "@/lib/use-go";
import { useMe } from "@/lib/use-me";

interface Entry {
  label: string;
  /** Other words that find it. */
  words?: string;
  right?: Right;
  href?: string;
  run?: () => void;
}

const places: Entry[] = [
  { label: pages.start.title, words: "home today waiting", href: pages.start.href },
  { label: pages.orders.title, right: "orders", href: pages.orders.href },
  { label: pages.customers.title, right: "customers", href: pages.customers.href },
  {
    label: pages.products.title,
    words: "stock parts",
    right: "products",
    href: pages.products.href,
  },
  { label: pages.report.title, words: "sales figures", right: "report", href: pages.report.href },
  { label: pages.changes.title, words: "history log", right: "changes", href: pages.changes.href },
  { label: pages.settings.title, right: "settings", href: pages.settings.href },
];

/** Finds an order, a customer, a product or a page from anywhere, and does what the keys do. */
export function FindAnything({
  open,
  onOpenChange,
  onKeys,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onKeys: () => void;
}) {
  const go = useGo();
  const me = useMe();
  const [query, setQuery] = useState("");
  const text = useDebouncedValue(query.trim(), 120);
  const { data, status, refetching, error } = useAnswer(
    open && text ? `find:${text}` : null,
    (signal) => searchAll(text, signal),
    { keep: true },
  );

  const actions: Entry[] = [
    { label: "New product", right: "products:change", href: pages.newProduct.href },
    { label: "Take the last change back", words: "undo", run: () => void undoLast() },
    { label: "Show the keys", words: "keyboard shortcuts help", run: onKeys },
  ];
  const fits = ({ label, words = "", right }: Entry) =>
    (!right || me.may(right)) &&
    `${label} ${words}`.toLowerCase().includes(query.trim().toLowerCase());
  const found = query.trim() ? data : undefined;
  const groups = [
    {
      label: "Orders",
      items: (found?.orders ?? []).map(
        ({ id, customer }): Entry => ({ label: `${id} ${customer}`, href: orderHref(id) }),
      ),
    },
    {
      label: "Customers",
      items: (found?.customers ?? []).map(
        ({ id, name, contact }): Entry => ({
          label: `${name}, ${contact}`,
          href: customerHref(id),
        }),
      ),
    },
    {
      label: "Products",
      items: (found?.products ?? []).map(
        ({ sku, name }): Entry => ({
          label: `${name} (${sku})`,
          href: `${pages.products.href}?q=${encodeURIComponent(sku)}`,
        }),
      ),
    },
    { label: "Pages", items: places.filter(fits) },
    { label: "Do", items: actions.filter(fits) },
  ].filter(({ items }) => items.length > 0);

  return (
    <CommandPalette open={open} onOpenChange={onOpenChange} hotkey={null}>
      <CommandPaletteContent
        title="Find anything"
        placeholder="An order's number, a name, a part"
        items={groups}
        filter={null}
        query={query}
        onQueryChange={setQuery}
        loading={query.trim() !== text || (text !== "" && (status === "pending" || refetching))}
        error={status === "error" && text ? String((error as Error).message) : undefined}
        onItemClick={({ href, run }) => {
          if (href) go(href);
          run?.();
        }}
      />
    </CommandPalette>
  );
}
