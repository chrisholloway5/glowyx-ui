import { cn } from "cn";
import { formatDate, Link, NextLink, PreviousLink, PreviousNext } from "glowyx-ui";
import type { ReactNode } from "react";
import { SheetFeedback } from "@/components/sheet-feedback";
import { versions } from "@/content/product";
import { locale, words } from "@/content/words";
import { type Sheet, sheetsOf } from "@/lib/handbook";

function Cell({
  name,
  className,
  children,
}: {
  name: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={cn("min-w-0 border-e border-b px-3 pt-1.5 pb-2", className)}>
      <dt className="text-muted-foreground text-xs">{name}</dt>
      <dd className="wrap-anywhere text-[0.9375rem]/snug">{children}</dd>
    </div>
  );
}

/** What stands in the corner of every technical drawing: which sheet it is, of how many, and from when. */
export function TitleBlock({ sheet }: { sheet: Sheet }) {
  const all = sheetsOf(sheet.version);
  const [before, after] = [all[sheet.place - 2], all[sheet.place]];
  return (
    <footer className="mt-16 border-foreground border-t-2">
      <dl className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] border-s md:grid-cols-[minmax(0,17fr)_minmax(0,26fr)_minmax(0,9fr)_minmax(0,16fr)_minmax(0,21fr)] print:grid-cols-4">
        <Cell name={words.sheet}>
          <span className="lettering me-2 text-3xl/none">{sheet.number}</span>
          <span className="text-muted-foreground">{words.sheetOf(sheet.place, all.length)}</span>
        </Cell>
        <Cell name={words.title}>{sheet.title}</Cell>
        <Cell name={words.version}>{versions.find(({ id }) => id === sheet.version)?.name}</Cell>
        <Cell name={words.changed}>
          <time dateTime={sheet.changed}>
            {formatDate(sheet.changed, { locale, dateStyle: "medium" })}
          </time>
        </Cell>
        <Cell name={words.plainText} className="max-md:col-span-2 print:hidden">
          <Link href={sheet.textHref} tone="default">
            {words.plainTextLink}
          </Link>
        </Cell>
      </dl>
      <div className="border-x border-b px-3 py-2.5 print:hidden">
        <SheetFeedback key={sheet.href} sheet={sheet.href} />
      </div>
      <PreviousNext variant="plain" label={words.way} className="mt-8 print:hidden">
        {before && (
          <PreviousLink
            href={before.href}
            title={before.title}
            section={`${before.number} ${before.chapter}`}
            label={words.previous}
          />
        )}
        {after && (
          <NextLink
            href={after.href}
            title={after.title}
            section={`${after.number} ${after.chapter}`}
            label={words.next}
          />
        )}
      </PreviousNext>
    </footer>
  );
}
