import { cn } from "cn";
import {
  formatDate,
  Link,
  NextLink,
  PreviousLink,
  PreviousNext,
  SiteFooter,
  SiteFooterLink,
  type SiteFooterProps,
} from "glowyx-ui";
import { PencilIcon } from "lucide-react";
import {
  type FooterLink,
  changed as ourChanged,
  edit as ourEdit,
  labels as ourLabels,
  links as ourLinks,
  locale as ourLocale,
  next as ourNext,
  previous as ourPrevious,
  version as ourVersion,
  type PageLink,
} from "./site-footer-docs-data";
import { FooterDocsQuestion } from "./site-footer-docs-question";

export interface SiteFooterDocsProps extends Omit<SiteFooterProps, "children"> {
  /** `null` on the first page, and `next` on the last. */
  previous?: PageLink | null;
  next?: PageLink | null;
  /** Whether it asks if the page helped. The answer is kept in the browser under `path`. */
  question?: boolean;
  /** Where the text of this page is written. */
  edit?: string | null;
  /** The day of the last change to the text, such as "2026-11-30". */
  changed?: string | null;
  locale?: string;
  links?: readonly FooterLink[];
  version?: string | null;
  labels?: Partial<typeof ourLabels>;
}

/** Titles of pages are short enough to be shown to their last word, also on a phone with large letters. */
const wholeTitle = "[&_[data-slot=page-link-title]]:line-clamp-none";

/** The end of a page of a documentation: where to read on, whether it helped, who can mend it, and how old it is. */
export function SiteFooterDocs({
  previous = ourPrevious,
  next = ourNext,
  path,
  question = true,
  edit = ourEdit,
  changed = ourChanged,
  locale = ourLocale,
  links = ourLinks,
  version = ourVersion,
  labels: ownLabels,
  className,
  ...props
}: SiteFooterDocsProps) {
  const labels = { ...ourLabels, ...ownLabels };
  const hasPages = Boolean(previous || next);
  const hasMiddle = Boolean(question || edit || changed);
  const hasEnd = links.length > 0 || Boolean(version);
  if (!hasPages && !hasMiddle && !hasEnd) return null;
  return (
    <SiteFooter path={path} {...props} className={cn("[container:foot/inline-size]", className)}>
      {hasPages && (
        <PreviousNext label={labels.pages}>
          {previous && (
            <PreviousLink
              {...previous}
              label={labels.previous}
              // On a phone the way on is the large one, and the way back a line above it.
              className={cn(
                wholeTitle,
                "@max-md:min-h-11 @max-md:border-transparent @max-md:bg-transparent @max-md:px-0 @max-md:py-1",
              )}
            />
          )}
          {next && <NextLink {...next} label={labels.next} className={wholeTitle} />}
        </PreviousNext>
      )}
      {hasMiddle && (
        <div
          className={cn(
            "flex flex-col gap-x-10 gap-y-4 @[36rem]/foot:flex-row @[36rem]/foot:items-start @[36rem]/foot:justify-between",
            hasPages && "mt-8 print:mt-0",
          )}
        >
          {question && (
            <div className="min-w-0 grow print:hidden noscript:hidden">
              {/* Another page asks anew. */}
              <FooterDocsQuestion key={path} page={path ?? undefined} labels={labels} />
            </div>
          )}
          {(edit || changed) && (
            <div
              className={cn(
                "flex min-w-0 flex-wrap items-center gap-x-6 gap-y-1 @[36rem]/foot:min-h-10",
                question && "@[36rem]/foot:max-w-[60%] @[36rem]/foot:justify-end",
              )}
            >
              {edit && (
                <Link href={edit} standalone variant="quiet" className="print:hidden">
                  <PencilIcon
                    aria-hidden="true"
                    className="me-1.5 inline size-3.5 align-[-0.125em]"
                  />
                  {labels.edit}
                </Link>
              )}
              {changed && (
                <span className="text-muted-foreground">
                  {labels.changed}{" "}
                  <time dateTime={changed} className="whitespace-nowrap" suppressHydrationWarning>
                    {formatDate(changed, { locale, dateStyle: "long" })}
                  </time>
                </span>
              )}
            </div>
          )}
        </div>
      )}
      {hasEnd && (
        <div
          className={cn(
            "flex flex-wrap items-center justify-between gap-x-10 gap-y-3",
            (hasPages || hasMiddle) && "mt-8 border-border border-t pt-6 print:mt-4",
            !version && "print:hidden",
          )}
        >
          {links.length > 0 && (
            <nav
              aria-label={labels.links}
              className="min-w-0 max-w-full @max-[30rem]/foot:w-full print:hidden"
            >
              <ul className="m-0 flex list-none flex-wrap gap-x-6 gap-y-1 p-0 @max-[30rem]/foot:grid @max-[30rem]/foot:grid-cols-[repeat(auto-fit,minmax(min(100%,9rem),1fr))] @max-[30rem]/foot:gap-y-0 @max-[30rem]/foot:*:flex @max-[30rem]/foot:*:min-h-11 @max-[30rem]/foot:*:items-center">
                {links.map(({ label, href }) => (
                  <li key={label} className="min-w-0">
                    <SiteFooterLink href={href}>{label}</SiteFooterLink>
                  </li>
                ))}
              </ul>
            </nav>
          )}
          {version && (
            <p className="min-w-0 text-muted-foreground tabular-nums wrap-anywhere">
              {labels.version} {version}
            </p>
          )}
        </div>
      )}
    </SiteFooter>
  );
}
