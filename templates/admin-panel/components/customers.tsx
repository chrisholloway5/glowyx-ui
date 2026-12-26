"use client";

import {
  Button,
  DescriptionList,
  EmptyState,
  EmptyStateDescription,
  EmptyStateTitle,
  formatDate,
  InlineEdit,
  ListDetail,
  ListDetailBack,
  ListDetailContent,
  ListDetailEmpty,
  ListDetailList,
  LocalTime,
  SearchField,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Skeleton,
  useHotkey,
} from "glowyx-ui";
import { Suspense, useEffect, useRef } from "react";
import { customerHref, orderHref, pages, site } from "@/content/site";
import { act } from "@/lib/act";
import { findCustomers, getCustomer, saveCustomerNote } from "@/lib/server";
import type { CustomerRow } from "@/lib/types";
import { prepare, useAnswer } from "@/lib/use-answer";
import { useMe } from "@/lib/use-me";
import { useSearchText } from "@/lib/use-search-text";
import { useSettings } from "@/lib/use-settings";
import { writeOrders } from "@/lib/walk";
import { Failure } from "./failure";
import { Money, moneyText, numberText } from "./money";
import { DueText, OrderStatus } from "./order-parts";
import { PageTop } from "./page-top";
import { More } from "./part";

const orders = {
  name: "By name",
  sales: "Most bought",
  last: "Ordered last",
} as const;
type By = keyof typeof orders;
const choices = Object.entries(orders).map(([value, label]) => ({ value: value as By, label }));

const greyLines = [...Array(12).keys()];

const sorts: Readonly<Record<By, (a: CustomerRow, b: CustomerRow) => number>> = {
  name: (a, b) => a.name.localeCompare(b.name, site.locale),
  sales: (a, b) => b.sales - a.sales,
  last: (a, b) => (b.lastOrder ?? 0) - (a.lastOrder ?? 0),
};

export function Customers() {
  return (
    <Suspense fallback={<CustomersAt search={null} setSearch={() => {}} />}>
      <CustomersHere />
    </Suspense>
  );
}

function CustomersHere() {
  const [search, setSearch] = useSearchText();
  return <CustomersAt search={search} setSearch={setSearch} />;
}

function CustomersAt({
  search,
  setSearch,
}: {
  search: string | null;
  setSearch: ReturnType<typeof useSearchText>[1];
}) {
  const { letters } = useSettings();
  const params = new URLSearchParams(search ?? "");
  const id = params.get("id");
  const text = params.get("q") ?? "";
  const by = choices.find(({ value }) => value === params.get("by"))?.value ?? "name";
  const answer = useAnswer("customers", findCustomers);
  const words = text.toLowerCase().split(/\s+/).filter(Boolean);
  const rows = answer.data
    ?.filter(({ name, town, contact, kind }) => {
      const all = `${name} ${town} ${contact} ${kind}`.toLowerCase();
      return words.every((word) => all.includes(word));
    })
    .sort(sorts[by]);

  const set = (change: Record<string, string | null>, push = false) =>
    setSearch(
      (last) => {
        const next = new URLSearchParams(last);
        for (const [name, value] of Object.entries(change)) {
          if (value) next.set(name, value);
          else next.delete(name);
        }
        return next.toString();
      },
      { push },
    );

  const at = rows?.findIndex((row) => row.id === id) ?? -1;
  const list = useRef<HTMLUListElement>(null);
  const step = (move: number) => {
    const next = rows?.[at < 0 ? 0 : at + move];
    if (next) set({ id: next.id }, at < 0);
  };
  useHotkey(letters ? "j" : null, () => step(1), { repeat: true });
  useHotkey(letters ? "k" : null, () => step(-1), { repeat: true });
  // The open one is in sight in the list, also after a key or a link from elsewhere.
  const isThere = rows !== undefined;
  useEffect(() => {
    if (id && isThere) {
      list.current?.querySelector("[aria-current]")?.scrollIntoView({ block: "nearest" });
    }
  }, [id, isThere]);
  // The ones beside it are there before anybody asks.
  const [after, before] = [rows?.[at + 1]?.id, at > 0 ? rows?.[at - 1]?.id : undefined];
  useEffect(() => {
    if (!id) return;
    for (const each of [after, before]) {
      if (each) prepare(`customer:${each}`, (signal) => getCustomer(each, signal));
    }
  }, [id, after, before]);

  return (
    <>
      <PageTop
        title={pages.customers.title}
        about={
          <span aria-live="polite">
            {!rows
              ? "\u00a0"
              : words.length > 0
                ? `${numberText(rows.length)} of ${numberText(answer.data?.length ?? 0)}`
                : `${numberText(rows.length)} workshops, shops and clubs`}
          </span>
        }
      />
      {answer.status === "error" ? (
        <Failure of={answer} />
      ) : (
        <ListDetail
          open={id !== null}
          onOpenChange={(open) => !open && set({ id: null })}
          listWidth="22rem"
          className="min-h-96 flex-1 md:h-[calc(100dvh-var(--glowyx-app-shell-bar)-5rem)] md:flex-none"
        >
          <ListDetailList label="Customers">
            <div className="sticky top-0 z-10 flex gap-2 border-border border-b bg-background p-3 lg:ps-6">
              <SearchField
                aria-label="Search customers"
                placeholder="Name, town, contact"
                size="sm"
                value={text}
                onValueChange={(value) => set({ q: value })}
                className="min-w-0 flex-1"
              />
              <Select
                items={choices}
                value={by}
                onValueChange={(value) => set({ by: value === "name" ? null : value })}
              >
                <SelectTrigger size="sm" aria-label="Order" className="w-34">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {choices.map(({ value, label }) => (
                    <SelectItem key={value} value={value}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {rows?.length === 0 ? (
              <EmptyState size="sm" live>
                <EmptyStateTitle>
                  {text ? "Nobody is called that" : "No customer yet"}
                </EmptyStateTitle>
                <EmptyStateDescription>
                  {text
                    ? "Try a part of the name or the town."
                    : "Whoever orders first stands here."}
                </EmptyStateDescription>
              </EmptyState>
            ) : (
              <ul ref={list} aria-busy={!rows}>
                {rows
                  ? rows.map((row) => (
                      <Row
                        key={row.id}
                        row={row}
                        by={by}
                        open={row.id === id}
                        href={hrefOf(params, row.id)}
                      />
                    ))
                  : greyLines.map((line) => (
                      <li
                        key={line}
                        className="flex h-13 flex-col justify-center gap-2 border-border border-b px-3 lg:ps-6"
                      >
                        <Skeleton className="h-3 w-3/5" />
                        <Skeleton className="h-2.5 w-2/5" />
                      </li>
                    ))}
              </ul>
            )}
          </ListDetailList>
          <ListDetailContent label="Customer" restoreKey={id ?? undefined}>
            {id ? (
              <CustomerOpen key={id} id={id} />
            ) : (
              <ListDetailEmpty>
                Choose a customer{letters && ", or go through them with J and K"}.
              </ListDetailEmpty>
            )}
          </ListDetailContent>
        </ListDetail>
      )}
    </>
  );
}

function hrefOf(params: URLSearchParams, id: string) {
  const next = new URLSearchParams(params);
  next.delete("id");
  const rest = next.toString();
  return `${customerHref(id)}${rest && `&${rest}`}`;
}

function Row({ row, by, open, href }: { row: CustomerRow; by: By; open: boolean; href: string }) {
  return (
    <li className="border-border border-b">
      <a
        href={href}
        aria-current={open || undefined}
        className="flex min-h-13 items-center gap-3 px-3 py-1.5 outline-hidden hover:bg-muted/60 focus-visible:outline-2 focus-visible:outline-ring focus-visible:-outline-offset-2 aria-current:bg-accent aria-current:text-accent-foreground lg:ps-6"
      >
        <span className="min-w-0 flex-1">
          <span className="block truncate font-medium text-sm">{row.name}</span>
          <span className="block truncate text-muted-foreground text-xs">
            {row.kind}, {row.town}
          </span>
        </span>
        <span className="shrink-0 text-end text-muted-foreground text-xs">
          {by === "last" ? (
            row.lastOrder ? (
              <LocalTime value={row.lastOrder} parts={{ day: "numeric", month: "short" }} />
            ) : (
              "never"
            )
          ) : (
            <span className="font-mono">{moneyText(row.sales, { round: true })}</span>
          )}
        </span>
      </a>
    </li>
  );
}

function CustomerOpen({ id }: { id: string }) {
  const me = useMe();
  const answer = useAnswer(`customer:${id}`, (signal) => getCustomer(id, signal));
  const { data } = answer;
  const back = <ListDetailBack label="All customers" />;
  if (answer.status === "error") {
    return (
      <div className="p-4">
        {back}
        <Failure of={answer} />
      </div>
    );
  }
  if (answer.status === "success" && !data) {
    return (
      <div className="p-4">
        {back}
        <EmptyState live>
          <EmptyStateTitle render={<h2>This customer isn’t here</h2>} />
          <EmptyStateDescription>The address may have a slip in it.</EmptyStateDescription>
        </EmptyState>
      </div>
    );
  }
  if (!data) {
    return (
      <div className="flex flex-col gap-4 p-4 lg:p-6" aria-busy>
        {back}
        <Skeleton className="h-6 w-56" />
        <Skeleton className="h-4 w-72" />
        <Skeleton className="h-4 w-64" />
      </div>
    );
  }
  const { customer, figures } = data;
  const all = `${pages.orders.href}?${writeOrders({
    filters: [{ id: "customer", field: "customer", operator: "is", value: [customer.name] }],
  })}`;
  const line = "border-border border-t px-4 py-4 lg:px-6";
  const heading = "mb-2 flex items-center font-medium text-muted-foreground text-sm";
  return (
    <article>
      <div className="px-4 pt-4 pb-4 lg:px-6">
        {back}
        <div>
          <div>
            <h2 className="font-semibold text-xl leading-7">{customer.name}</h2>
            <p className="text-muted-foreground text-sm">
              {customer.kind} in {customer.town}, since{" "}
              {formatDate(customer.since, {
                locale: site.locale,
                parts: { month: "long", year: "numeric" },
              })}
            </p>
          </div>
        </div>
      </div>
      <section className={line} aria-label="Contact">
        <DescriptionList
          size="sm"
          columns={2}
          aria-label="Contact"
          items={[
            { term: "Contact", value: customer.contact },
            {
              term: "Phone",
              value: (
                <a
                  className="underline underline-offset-4"
                  href={`tel:${customer.phone.replaceAll(" ", "")}`}
                >
                  {customer.phone}
                </a>
              ),
            },
            {
              term: "Email",
              value: (
                <a className="underline underline-offset-4" href={`mailto:${customer.email}`}>
                  {customer.email}
                </a>
              ),
              copy: customer.email,
            },
            { term: "Address", value: customer.address, copy: customer.address },
          ]}
        />
      </section>
      <section className={line} aria-labelledby="note">
        <h3 id="note" className={heading}>
          Note
        </h3>
        <InlineEdit
          label="note"
          size="sm"
          multiline
          readOnly={!me.may("customers:change")}
          value={customer.note}
          placeholder={me.may("customers:change") ? "Write what the others should know" : "None"}
          onSave={async (note) => {
            if (!(await act(() => saveCustomerNote(id, note.trim()))))
              throw new Error("It wasn't saved.");
          }}
          className="max-w-prose"
        />
      </section>
      <section className={line} aria-labelledby="theirs">
        <h3 id="theirs" className={heading}>
          <span className="flex-1">
            {numberText(figures.orders)} orders, {moneyText(figures.sales)}
          </span>
          <More href={all}>All of them</More>
        </h3>
        <ul>
          {data.orders.map((order) => (
            <li
              key={order.id}
              className="grid min-h-8.5 grid-cols-[4rem_minmax(0,1fr)_auto] items-center gap-x-3 border-border border-t text-sm first:border-t-0 sm:grid-cols-[4rem_7rem_minmax(0,1fr)_auto]"
            >
              <a
                href={orderHref(order.id)}
                className="rounded-sm font-medium font-mono text-[0.94em] underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2"
              >
                {order.id}
              </a>
              <OrderStatus order={order} />
              <span className="max-sm:hidden">
                <DueText order={order} />
              </span>
              <Money cents={order.total} />
            </li>
          ))}
        </ul>
        {data.orders.length === 0 && <p className="text-sm">None yet.</p>}
      </section>
      <div className={`${line} border-b-0`}>
        <Button variant="outline" size="sm" render={<a href={`mailto:${customer.email}`} />}>
          Write to {customer.contact.split(" ")[0]}
        </Button>
      </div>
    </article>
  );
}
