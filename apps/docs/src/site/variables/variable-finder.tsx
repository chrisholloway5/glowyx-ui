"use client";

import { cn } from "cn";
import { Input, Label } from "glowyx-ui";
import { type ReactNode, useDeferredValue, useEffect, useId, useState } from "react";
import { focusFilter } from "../focus-on-navigate";
import { useListQuery } from "../list-query";
import { SiteLink } from "../site-link";
import { countOf, findVariables, type VariableGroup } from "./rows.ts";
import { VariableParts } from "./variable-table";

const NO_NAMES: readonly string[] = [];

/** All of them, once somebody looks for one: the page itself has only its own. */
const load = () => import("../../generated/variables").then(({ variables }) => variables);

const chip =
  "inline-flex min-h-9 items-center gap-1.5 rounded-md border border-border px-3 text-muted-foreground text-sm hover:text-foreground focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring aria-[current]:border-foreground aria-[current]:bg-muted aria-[current]:text-foreground";

/** The groups to go to, and a field that looks through all of them at once. What it finds takes the place of `children`. */
export function VariableFinder({
  groups,
  current,
  within,
  children,
}: {
  groups: readonly { id: string; title: string; count: number }[];
  /** The id of the group whose page this is. */
  current?: string;
  /** The id of the group that this page is a part of. */
  within?: string;
  children: ReactNode;
}) {
  const inputId = useId();
  const [{ q }, change] = useListQuery(NO_NAMES);
  const words = useDeferredValue(q).trim();
  const [all, setAll] = useState<readonly VariableGroup[]>();
  const [failed, setFailed] = useState(false);
  const total = groups.reduce((sum, { count }) => sum + count, 0);
  const looking = words !== "";

  const get = () => {
    if (all) return;
    setFailed(false);
    load().then(setAll, () => setFailed(true));
  };
  // biome-ignore lint/correctness/useExhaustiveDependencies: once words are there, from the field or from the address
  useEffect(() => {
    if (looking) get();
  }, [looking]);

  const found = looking && all ? findVariables(all, words) : [];
  const number = found.reduce((sum, group) => sum + countOf(group), 0);

  return (
    <div className="flex flex-col gap-10">
      <div className="flex flex-col gap-5">
        <search className="flex max-w-xl flex-col gap-2" data-needs-script="">
          <Label htmlFor={inputId}>Find a variable</Label>
          <Input
            id={inputId}
            type="search"
            autoComplete="off"
            spellCheck={false}
            placeholder="--primary, focus, text on a card"
            value={q}
            onFocus={get}
            onValueChange={(next) => change({ q: next })}
          />
          <p role="status" className="text-muted-foreground text-sm empty:hidden">
            {looking && all ? `${number} of ${total}` : ""}
          </p>
        </search>
        {/* On a phone they would stand between the words and what they find. */}
        <nav
          aria-label="Groups of variables"
          className={looking && all ? "max-sm:hidden" : undefined}
        >
          <ul className="flex flex-wrap gap-2">
            {groups.map(({ id, title, count }) => (
              <li key={id}>
                <SiteLink
                  href={`/docs/variables/${id}/`}
                  className={chip}
                  {...(id === current && { "aria-current": "page" })}
                  {...(id === within && { "aria-current": "true" })}
                >
                  {title} <span className="text-muted-foreground tabular-nums">{count}</span>
                </SiteLink>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      {looking && all && number === 0 ? (
        <p className="max-w-prose">
          No variable has all of these words.{" "}
          <button
            type="button"
            onClick={(press) => {
              change({ q: "" });
              focusFilter(press);
            }}
            className="cursor-pointer rounded-sm underline underline-offset-4 focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring"
          >
            Show them all again
          </button>
        </p>
      ) : null}
      {looking && failed ? (
        <p className="max-w-prose">
          The list couldn&apos;t be loaded.{" "}
          <button
            type="button"
            onClick={get}
            className="cursor-pointer rounded-sm underline underline-offset-4 focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring"
          >
            Try again
          </button>
        </p>
      ) : null}
      {found.map(({ id, title, parts }) => (
        <section key={id} aria-labelledby={`found-in-${id}`} className="flex flex-col gap-4">
          <h2 id={`found-in-${id}`} className="font-bold text-2xl tracking-tight">
            {title}
          </h2>
          <VariableParts title={title} parts={parts} level={3} prefix="found-" />
        </section>
      ))}
      {/* Hidden and not taken away, so that nothing is drawn anew when the words go. */}
      <div className={cn("flex flex-col gap-14", looking && all && "hidden")}>{children}</div>
    </div>
  );
}
