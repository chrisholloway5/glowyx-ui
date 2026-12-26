"use client";

import { cn } from "cn";
import {
  buttonVariants,
  findText,
  Link,
  SearchField,
  SearchHighlight,
  SiteFooter,
  SiteFooterBar,
  SiteFooterLink,
  type SiteFooterProps,
} from "glowyx-ui";
import { ArrowRightIcon, ChevronDownIcon } from "lucide-react";
import { type ReactNode, useId, useRef, useState } from "react";
import {
  type DirectoryGroup,
  type FooterLink,
  brand as ourBrand,
  groups as ourGroups,
  labels as ourLabels,
  legal as ourLegal,
  sisters as ourSisters,
  siteMap as ourSiteMap,
  text,
} from "./site-footer-directory-data";

export interface SiteFooterDirectoryProps extends Omit<SiteFooterProps, "children"> {
  /** The level of the groups' headings. */
  headingLevel?: 2 | 3 | 4 | 5 | 6;
  brand?: ReactNode;
  /** Where the logo leads. */
  home?: string;
  groups?: readonly DirectoryGroup[];
  /** How many links of a group are shown. The field finds the others too. */
  most?: number;
  /** How many groups are open at first on a phone. */
  openOnPhone?: number;
  siteMap?: FooterLink | null;
  /**
   * The address of the site's search, such as "/search". Enter then sends the words there as `q`, also
   * without scripts. Without it the field only looks through these links.
   */
  searchAction?: string | null;
  sisters?: { heading: string; links: readonly FooterLink[] } | null;
  rights?: ReactNode;
  legal?: readonly FooterLink[];
  labels?: Partial<typeof ourLabels>;
}

/** Each word as people may have typed it: on a keyboard without ü they write "Muell". */
const spellings = (query: string) =>
  query
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => [word, word.replace(/([aou])e/gi, "$1")]);

const has = (text: string, words: readonly string[]) =>
  words.some((word) => findText(text, [word]).length > 0);

const focusRing =
  "rounded-sm focus-visible:outline-(length:--glowyx-ring-width,3px) focus-visible:outline-ring focus-visible:outline-offset-2";

/** A site map for a large site: many groups set like the index of a book, and a field that looks through them. */
export function SiteFooterDirectory({
  headingLevel = 2,
  brand = ourBrand,
  home = "/",
  groups = ourGroups,
  most = 8,
  openOnPhone = 2,
  siteMap = ourSiteMap,
  searchAction = null,
  sisters = ourSisters,
  rights = text.rights,
  legal = ourLegal,
  labels: ownLabels,
  className,
  ...props
}: SiteFooterDirectoryProps) {
  const labels = { ...ourLabels, ...ownLabels };
  const id = useId();
  const [query, setQuery] = useState("");
  const [turned, setTurned] = useState<ReadonlySet<number>>(new Set());
  // Fewer links would make the page shorter, and the field would slide away under the hands of whoever types.
  const list = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState<number>();

  const words = spellings(query);
  const isLooking = words.length > 0;
  const shown = groups.map(({ heading, links, all }) => ({
    heading,
    all,
    links: isLooking
      ? links.filter(({ label }) =>
          words.every((spelling) => has(label, spelling) || has(heading, spelling)),
        )
      : links.slice(0, most),
  }));
  const total = groups.reduce((sum, { links }) => sum + links.length, 0);
  const found = shown.reduce((sum, { links }) => sum + links.length, 0);
  const count = isLooking ? labels.found(found, total) : labels.total(total);
  const marked = (label: string) =>
    isLooking ? <SearchHighlight query={words.flat()}>{label}</SearchHighlight> : label;
  const Heading = `h${headingLevel}` as "h2";

  return (
    <SiteFooter
      variant="line"
      {...props}
      className={cn("wrap-break-word [container:foot/inline-size]", className)}
    >
      <div className="flex flex-wrap items-start justify-between gap-x-12 gap-y-6">
        <a href={home} className={cn("max-w-full py-1 text-foreground", focusRing)}>
          {brand}
          <span className="sr-only">, {labels.home}</span>
        </a>
        <search className="min-w-0 max-w-full grow basis-72 @[40rem]/foot:max-w-80">
          <form
            action={searchAction ?? undefined}
            onSubmit={(event) => {
              if (!searchAction || !isLooking) event.preventDefault();
            }}
            // Without scripts it would do nothing.
            className={cn(!searchAction && "noscript:hidden")}
          >
            <SearchField
              name="q"
              aria-label={labels.find}
              placeholder={labels.find}
              clearLabel={labels.clear}
              autoComplete="off"
              resultText={isLooking ? count : ""}
              value={query}
              onValueChange={(next) => {
                if (!isLooking) setHeight(list.current?.offsetHeight);
                setQuery(next);
              }}
            />
          </form>
          <p className="mt-2 flex flex-wrap justify-between gap-x-4 text-muted-foreground">
            <span className="py-1 tabular-nums">{count}</span>
            {siteMap && <SiteFooterLink href={siteMap.href}>{siteMap.label}</SiteFooterLink>}
          </p>
        </search>
      </div>

      <div ref={list} className="mt-8" style={{ minHeight: isLooking ? height : undefined }}>
        {found > 0 && (
          <nav
            aria-label={labels.links}
            // As many columns as there is room for, up to five on a wide page. No group breaks over two.
            className="columns-[11.5rem] gap-x-8 @max-[28rem]/foot:border-border @max-[28rem]/foot:border-b"
          >
            {shown.map(({ heading, links, all }, at) => {
              if (links.length === 0) return null;
              const isOpen = isLooking || at < openOnPhone !== turned.has(at);
              return (
                <div
                  key={heading}
                  className="break-inside-avoid border-border border-t pt-3 pb-8 @max-[28rem]/foot:py-0"
                >
                  <Heading
                    id={`${id}-${at}`}
                    className="m-0 font-semibold text-foreground @[28rem]/foot:mb-1.5"
                  >
                    {/* Twice, and the styles take one of them away for everybody, screen readers too. */}
                    <span
                      className={cn(
                        !isLooking && "@max-[28rem]/foot:hidden",
                        isLooking && "block py-3 @[28rem]/foot:py-0",
                        "noscript:block",
                      )}
                    >
                      {marked(heading)}
                    </span>
                    {!isLooking && (
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        aria-controls={`${id}-${at}-links`}
                        onClick={() =>
                          setTurned((before) => {
                            const next = new Set(before);
                            if (!next.delete(at)) next.add(at);
                            return next;
                          })
                        }
                        className={cn(
                          "flex min-h-12 w-full cursor-(--glowyx-cursor-action,pointer) items-center justify-between gap-3 py-2 text-start font-semibold noscript:hidden @[28rem]/foot:hidden",
                          focusRing,
                        )}
                      >
                        <span className="min-w-0">{heading}</span>
                        <ChevronDownIcon
                          aria-hidden="true"
                          className={cn(
                            "size-4 shrink-0 text-muted-foreground transition-transform duration-150 motion-reduce:transition-none",
                            isOpen && "rotate-180",
                          )}
                        />
                      </button>
                    )}
                  </Heading>
                  <ul
                    id={`${id}-${at}-links`}
                    aria-labelledby={`${id}-${at}`}
                    className={cn(
                      "m-0 list-none p-0 @max-[28rem]/foot:pb-4",
                      // By a class for narrow footers: what is folded there is open on a wide page.
                      !isOpen && "@max-[28rem]/foot:not-print:hidden noscript:block!",
                    )}
                  >
                    {links.map(({ label, href }) => (
                      <li key={label}>
                        <SiteFooterLink href={href}>{marked(label)}</SiteFooterLink>
                      </li>
                    ))}
                    {all && !isLooking && (
                      <li>
                        <SiteFooterLink
                          href={all.href}
                          className="font-medium text-foreground"
                          icon={<ArrowRightIcon className="rtl:-scale-x-100" />}
                        >
                          {all.label}
                        </SiteFooterLink>
                      </li>
                    )}
                  </ul>
                </div>
              );
            })}
          </nav>
        )}
        {isLooking && found === 0 && (
          <div className="border-border border-t pt-6">
            <p className="text-base text-foreground">{labels.nothing(query.trim())}</p>
            <div className="mt-3">
              {searchAction ? (
                <a
                  href={`${searchAction}?q=${encodeURIComponent(query.trim())}`}
                  className={cn(
                    buttonVariants({ variant: "outline" }),
                    "h-auto min-h-10 max-w-full whitespace-normal py-2",
                  )}
                >
                  {labels.searchAll}
                </a>
              ) : (
                siteMap && (
                  <Link
                    href={siteMap.href}
                    standalone
                    icon={<ArrowRightIcon className="rtl:-scale-x-100" />}
                  >
                    {siteMap.label}
                  </Link>
                )
              )}
            </div>
          </div>
        )}
      </div>

      {sisters && (
        <div className="mt-8 flex flex-wrap items-baseline gap-x-6 gap-y-1">
          <Heading id={`${id}-sisters`} className="m-0 font-semibold text-foreground">
            {sisters.heading}
          </Heading>
          <ul
            aria-labelledby={`${id}-sisters`}
            className="m-0 flex list-none flex-wrap gap-x-6 p-0"
          >
            {sisters.links.map(({ label, href }) => (
              <li key={label} className="min-w-0">
                <SiteFooterLink href={href}>{label}</SiteFooterLink>
              </li>
            ))}
          </ul>
        </div>
      )}
      <SiteFooterBar className="mt-6 border-border border-t pt-6">
        <p>{rights}</p>
        {legal.map(({ label, href }) => (
          <SiteFooterLink key={label} href={href}>
            {label}
          </SiteFooterLink>
        ))}
      </SiteFooterBar>
    </SiteFooter>
  );
}
