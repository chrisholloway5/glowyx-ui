"use client";

import { cn } from "cn";
import { buttonVariants, Link, SectionItemTitle, Truncate } from "glowyx-ui";
import { ArrowLeftIcon, ArrowRightIcon } from "lucide-react";
import { type ReactNode, useMemo, useSyncExternalStore } from "react";
import type { Action, labels as ourLabels } from "./not-found-page-data";
import { closestPages, isSame, type PageLink, readable } from "./not-found-page-guess";

/**
 * The words are handed in and not imported: the file they stand in has drawings, which would come along to the
 * browser. A sentence that is made by a function is written before, as a server can't hand over a function.
 */
export type Words = Omit<typeof ourLabels, "removed">;

/** A page that you took down. */
export interface GonePage {
  href: string;
  /** Says since when it is gone. */
  text: string;
  instead?: PageLink | undefined;
}

const never = () => () => {};
/** Something that only the browser knows. The server says nothing, since one file answers every wrong address. */
const useBrowser = (read: () => string) => useSyncExternalStore(never, read, () => "");

const here = () => location.pathname;

/** The page of this site whose link led here, if one did. */
const cameFrom = () =>
  document.referrer.startsWith(`${location.origin}/`) && document.referrer !== location.href
    ? document.referrer
    : "";

/** Whether the page before is one of this site. Older browsers know it only of the page whose link led here. */
function before() {
  const { navigation } = window as { navigation?: { canGoBack: boolean } };
  return (navigation ? navigation.canGoBack : history.length > 1 && cameFrom()) ? "yes" : "";
}

function PageLinks({ pages }: { pages: readonly PageLink[] }) {
  return (
    // Side by side where there is room: a line more would push down what follows.
    <ul className="mt-1 flex flex-wrap items-start gap-x-7 gap-y-1 *:max-w-full">
      {pages.map(({ title, href }) => (
        <li key={href}>
          <Link
            href={href}
            standalone
            icon={<ArrowRightIcon className="rtl:-scale-x-100" />}
            className="font-medium text-lg"
          >
            {title}
          </Link>
        </li>
      ))}
    </ul>
  );
}

export interface NotFoundPageAddressProps {
  address: string | undefined;
  pages: readonly PageLink[];
  removed: readonly GonePage[];
  labels: Words;
  /** What stands in the place of a guess when there is none, and until the script is there. */
  children: ReactNode;
}

/** The address that was asked for, and what it may have meant. */
export function NotFoundPageAddress({
  address,
  pages,
  removed,
  labels,
  children,
}: NotFoundPageAddressProps) {
  const inWindow = useBrowser(here);
  const wanted = address ?? inWindow;
  const asked = readable(wanted);
  const gone = wanted ? removed.find(({ href }) => isSame(href, wanted)) : undefined;
  const isGone = gone !== undefined;
  // A sitemap may have thousands of pages, and what this stands in may draw it again at any time.
  const guesses = useMemo(
    () => (isGone ? [] : closestPages(wanted, pages)),
    [isGone, wanted, pages],
  );
  const knows = isGone || guesses.length > 0;

  return (
    <>
      {/* As high from the start as with the address in it, and one line however long that is. */}
      <p className="mt-4 h-8">
        {asked && (
          <>
            <span className="sr-only">{labels.asked} </span>
            <code
              dir="ltr"
              className="inline-flex h-8 max-w-full items-center rounded-md bg-foreground/6 px-2.5 font-mono text-sm"
            >
              <Truncate at="middle" keepEnd={10}>
                {asked}
              </Truncate>
            </code>
          </>
        )}
      </p>
      {/* The room for it, and for the space to what follows, which three lines may take a part of. */}
      <div className="mt-5 grid min-h-25 grid-cols-1 pb-3 *:col-start-1 *:row-start-1">
        {/* It keeps its room when something better takes its place, or what follows would move up. */}
        {children && <div className={cn(knows && "invisible")}>{children}</div>}
        {knows && (
          <div>
            {gone ? (
              <>
                <p>
                  {gone.text}
                  {gone.instead && ` ${labels.instead}`}
                </p>
                {gone.instead && <PageLinks pages={[gone.instead]} />}
              </>
            ) : (
              <>
                <SectionItemTitle size="sm">{labels.guess}</SectionItemTitle>
                <PageLinks pages={guesses} />
              </>
            )}
          </div>
        )}
      </div>
    </>
  );
}

/** A letter to you, with both addresses in it. */
const letterTo = ({ href }: Action, subject: string, lines: readonly string[]) =>
  href.startsWith("mailto:") && !href.includes("?")
    ? `${href}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(lines.join("\n"))}`
    : href;

/** For somebody whom a page of this site has led here: the way back, and a way to tell you. */
export function NotFoundPageWay({
  report,
  labels,
  className,
  children,
}: {
  report?: Action | null;
  labels: Words;
  className?: string;
  /** What stands before it from the start. */
  children?: ReactNode;
}) {
  const from = useBrowser(cameFrom);
  const canGoBack = useBrowser(before);
  if (!children && !canGoBack && !(from && report)) return null;
  return (
    <div className={cn("flex flex-wrap items-center gap-x-4 gap-y-3 *:max-w-full", className)}>
      {children}
      {canGoBack && (
        <button
          type="button"
          onClick={() => history.back()}
          className={cn(
            buttonVariants({ variant: "ghost" }),
            "@max-2xl:h-auto @max-2xl:min-h-10 @max-2xl:whitespace-normal @max-2xl:py-2 @max-2xl:text-start",
          )}
        >
          <ArrowLeftIcon className="rtl:-scale-x-100" />
          <span className="min-w-0 wrap-anywhere">{labels.back}</span>
        </button>
      )}
      {from && report && (
        <p className="text-muted-foreground text-sm">
          {labels.ours}{" "}
          <Link href={letterTo(report, labels.letter, [from, location.href])} tone="default">
            {report.label}
          </Link>
        </p>
      )}
    </div>
  );
}
