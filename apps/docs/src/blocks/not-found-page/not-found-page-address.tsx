"use client";

import { buttonVariants, formatDate, Link, SectionItemTitle, Truncate } from "glowyx-ui";
import { ArrowLeftIcon, ArrowRightIcon } from "lucide-react";
import { type ReactNode, useSyncExternalStore } from "react";
import { type Action, labels as ourLabels, type RemovedPage } from "./not-found-page-data";
import { closestPages, isSame, type PageLink, readable } from "./not-found-page-guess";

type Labels = Partial<typeof ourLabels> | undefined;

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
    <ul className="mt-1 flex flex-col items-start gap-1 *:max-w-full">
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
  removed: readonly RemovedPage[];
  locale: string;
  labels: Labels;
  /** What stands in the place of a guess when there is none, and until the script is there. */
  children: ReactNode;
}

/** The address that was asked for, and what it may have meant. */
export function NotFoundPageAddress({
  address,
  pages,
  removed,
  locale,
  labels: ownLabels,
  children,
}: NotFoundPageAddressProps) {
  const labels = { ...ourLabels, ...ownLabels };
  const inWindow = useBrowser(here);
  const asked = readable(address ?? inWindow);
  const gone = removed.find(({ href }) => isSame(href, asked));
  const guesses = gone ? [] : closestPages(asked, pages);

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
      <div className="mt-5 min-h-17">
        {guesses.length > 0 ? (
          <>
            <SectionItemTitle size="sm">{labels.guess}</SectionItemTitle>
            <PageLinks pages={guesses} />
          </>
        ) : gone ? (
          <>
            <p>
              {labels.removed(formatDate(gone.date, { locale, dateStyle: "long" }))}
              {gone.instead && ` ${labels.instead}`}
            </p>
            {gone.instead && <PageLinks pages={[gone.instead]} />}
          </>
        ) : (
          children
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
  labels: ownLabels,
}: {
  report?: Action | null;
  labels: Labels;
}) {
  const labels = { ...ourLabels, ...ownLabels };
  const from = useBrowser(cameFrom);
  const canGoBack = useBrowser(before);
  return (
    <>
      {canGoBack && (
        <button
          type="button"
          onClick={() => history.back()}
          className={buttonVariants({ variant: "ghost" })}
        >
          <ArrowLeftIcon className="rtl:-scale-x-100" />
          {labels.back}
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
    </>
  );
}
