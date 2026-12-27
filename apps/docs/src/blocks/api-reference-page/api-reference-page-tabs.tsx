"use client";

import { cn } from "cn";
import { Tabs, TabsContent, TabsList, TabsSync, TabsTrigger } from "glowyx-ui";
import type { ReactNode } from "react";

export interface ApiCodeProps {
  title: string;
  /** The name of the row of tabs. */
  label: string;
  /** All frames with the same one change together, and the choice is kept for the next visit. */
  choice?: string;
  tabs: readonly { name: string; content: ReactNode }[];
}

/** A frame with code and a tab for each language or answer. */
export function ApiCode({ title, label, choice, tabs }: ApiCodeProps) {
  const names = tabs.map(({ name }) => name);
  const content = (
    <>
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-x-4 border-border border-b ps-4 pe-1">
        <p className="py-2 font-medium text-sm">{title}</p>
        <TabsList
          variant="line"
          size="sm"
          aria-label={label}
          className="-mb-px w-auto print:hidden noscript:hidden"
        >
          {names.map((name) => (
            <TabsTrigger key={name} value={name}>
              {name}
            </TabsTrigger>
          ))}
        </TabsList>
      </div>
      {tabs.map(({ name, content: code }) => (
        <TabsContent
          key={name}
          value={name}
          keepMounted
          // The code in it can be reached already.
          tabIndex={-1}
          // Tailwind's reset lets nothing show what has the attribute `hidden`, so a class hides it.
          render={(panel) => <div {...panel} hidden={undefined} />}
          className={cn(
            "min-w-0 data-hidden:hidden",
            // Answers differ, and all of them belong on paper. A request is the same in each language.
            !choice && "print:block! noscript:block!",
          )}
        >
          {!choice && (
            <p className="hidden px-4 pt-3 font-medium text-sm print:block noscript:block">
              {name}
            </p>
          )}
          {code}
        </TabsContent>
      ))}
    </>
  );
  const frame = cn(
    // Dark on a light page too, and ink on paper.
    "dark min-w-0 gap-0 overflow-hidden rounded-(--glowyx-radius-card,--theme(--radius-xl)) border border-border bg-card text-card-foreground [--glowyx-code-frame-background:var(--card)]",
    "print:break-inside-avoid print:border-[#aaa] print:bg-transparent print:[&_*]:border-[#aaa]! print:[&_*]:text-black!",
  );
  return choice ? (
    <TabsSync syncKey={choice} values={names} className={frame}>
      {content}
    </TabsSync>
  ) : (
    <Tabs defaultValue={names[0]} className={frame}>
      {content}
    </Tabs>
  );
}
