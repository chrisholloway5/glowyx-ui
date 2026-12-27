"use client";

import { cn } from "cn";
import {
  addressField,
  Badge,
  Button,
  Callout,
  ChoiceChip,
  ChoiceChips,
  findText,
  formatDate,
  Link,
  List,
  ListItem,
  SearchField,
  SearchHighlight,
  SectionItemTitle,
  useAddressState,
} from "glowyx-ui";
import { ArrowRightIcon } from "lucide-react";
import { memo, useDeferredValue, useEffect, useId, useMemo, useRef, useState } from "react";
import {
  type ChangeKind,
  labels as ourLabels,
  releases as ourReleases,
  type Release,
} from "./changelog-page-data";

const kinds = ["new", "better", "fixed"] as const;
const dots = { new: "bg-success", better: "bg-info", fixed: "bg-muted-foreground" };
/** `?kind=fixed&q=print`: a link can lead to what somebody has found. */
const fields = { q: addressField.text(), kind: addressField.choice(kinds, null) };

type Labels = typeof ourLabels;
type Changes = Partial<Record<ChangeKind, readonly string[]>>;

const countOf = (changes: Changes = {}) =>
  kinds.reduce((sum, kind) => sum + (changes[kind]?.length ?? 0), 0);

/** The lines of a release that somebody asked for, or nothing if it has none. */
function matching(release: Release, kind: ChangeKind | null, words: readonly string[]) {
  const has = (text = "") => words.every((word) => findText(text, word).length > 0);
  // Its title speaks for all of its lines.
  const all = has([release.title, release.description, release.version].join(" "));
  const found: Changes = {};
  for (const each of kinds) {
    if (kind && kind !== each) continue;
    const lines = release.changes?.[each]?.filter((line) => all || has(line));
    if (lines?.length) found[each] = lines;
  }
  return countOf(found) > 0 || (all && !kind) ? found : undefined;
}

const Entry = memo(function Entry({
  release,
  changes,
  query,
  newest,
  folded,
  brief,
  locale,
  labels,
}: {
  release: Release;
  changes: Changes;
  query: string;
  newest: boolean;
  folded: boolean;
  /** Among what somebody has searched for the words are enough. */
  brief: boolean;
  locale: string;
  labels: Labels;
}) {
  const { id, date, version, title, description, notice, link } = release;
  const own = useId();
  return (
    <li
      id={id}
      tabIndex={-1}
      className={cn(
        "group/release relative scroll-mt-[calc(max(0px,var(--glowyx-sticky-top,var(--glowyx-inset-top,0px))-var(--glowyx-kept-top,0px))+2rem)] mb-14 rounded-sm last:mb-0 focus-visible:outline-(length:--glowyx-ring-width,3px) focus-visible:outline-ring focus-visible:outline-offset-8 @5xl:grid @5xl:grid-cols-12 @5xl:mb-20 @5xl:gap-x-8 @5xl:last:mb-0",
        // In the page for a link and for a search engine, and out of sight until somebody asks for it. Without
        // scripts nobody can ask, so it is in sight.
        folded && "not-target:hidden noscript:block! noscript:@5xl:grid!",
      )}
    >
      <div className="@5xl:col-span-3">
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-muted-foreground text-sm @5xl:sticky @5xl:top-[calc(var(--glowyx-sticky-top,var(--glowyx-inset-top,0px))+2rem)] @5xl:pt-1.5">
          <time dateTime={date} suppressHydrationWarning>
            {formatDate(date, { locale, dateStyle: "long" })}
          </time>
          {version && (
            <Badge variant="outline" className="h-auto max-w-full whitespace-normal wrap-anywhere">
              <span className="sr-only">{labels.version} </span>
              {version}
            </Badge>
          )}
        </p>
      </div>
      <div className="relative mt-3 min-w-0 @5xl:col-span-8 @5xl:col-start-4 @5xl:mt-0 @5xl:ps-12">
        <span
          aria-hidden="true"
          className={cn(
            "absolute start-0 top-3 -bottom-23 border-border border-s @max-5xl:hidden group-last/release:-bottom-0",
            "before:absolute before:top-0 before:-start-[5.5px] before:size-2.5 before:rounded-full before:border-2 before:border-border before:bg-(--glowyx-section-ground)",
            newest &&
              "before:border-primary before:bg-primary before:shadow-[0_0_0_4px_color-mix(in_oklab,var(--primary)_20%,transparent)]",
            "group-target/release:before:border-primary",
          )}
        />
        <SectionItemTitle size="lg" className="print:break-after-avoid-page">
          <a
            href={`#${id}`}
            className="rounded-xs underline-offset-4 hover:underline focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring"
          >
            <SearchHighlight query={query}>{title}</SearchHighlight>
          </a>
        </SectionItemTitle>
        {description && (
          <p className="mt-3 max-w-prose text-pretty text-muted-foreground">
            <SearchHighlight query={query}>{description}</SearchHighlight>
          </p>
        )}
        {notice && (
          <Callout tone="warning" toneLabel={null} className="mt-5">
            <strong>{labels.notice}</strong> {notice}
          </Callout>
        )}
        {!brief && release.picture && (
          <div className="mt-6 overflow-hidden rounded-xl border border-border bg-card print:break-inside-avoid-page">
            {release.picture}
          </div>
        )}
        {kinds.map((kind) => {
          const lines = changes[kind];
          return (
            lines && (
              <div
                key={kind}
                className="mt-6 grid grid-cols-1 gap-x-4 gap-y-1.5 @2xl:grid-cols-[5.5rem_minmax(0,1fr)]"
              >
                <p
                  id={own + kind}
                  className="flex items-center gap-2 self-start font-semibold text-sm/6"
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      "size-2 shrink-0 rounded-full forced-colors:bg-[CanvasText]",
                      dots[kind],
                    )}
                  />
                  {labels.kinds[kind]}
                </p>
                <List
                  marker="none"
                  aria-labelledby={own + kind}
                  className="gap-y-2.5 @2xl:gap-y-1.5"
                >
                  {lines.map((line) => (
                    <ListItem key={line}>
                      <SearchHighlight query={query}>{line}</SearchHighlight>
                    </ListItem>
                  ))}
                </List>
              </div>
            )
          );
        })}
        {link && (
          <Link
            href={link.href}
            standalone
            variant="quiet"
            icon={<ArrowRightIcon className="rtl:-scale-x-100" />}
            className="mt-6 font-medium"
          >
            {link.label}
          </Link>
        )}
      </div>
    </li>
  );
});

export interface ChangelogPageListProps {
  /** Your own. The default ones aren't sent by the server, or the page would hold all of them twice. */
  releases: readonly Release[] | undefined;
  first: number;
  locale: string;
  labels: Partial<Labels> | undefined;
}

/** The releases with their search and their filter: the part of the page that runs in the browser. */
export function ChangelogPageList({
  releases = ourReleases,
  first,
  locale,
  labels: ownLabels,
}: ChangelogPageListProps) {
  const labels = useMemo(() => ({ ...ourLabels, ...ownLabels }), [ownLabels]);
  const [{ q, kind }, setAddress] = useAddressState(fields);
  const [shown, setShown] = useState(first);
  const list = useRef<HTMLOListElement>(null);

  // Typing doesn't wait for a long list.
  const query = useDeferredValue(q);
  const asked = query.trim() !== "" || kind !== null;
  const found = useMemo(() => {
    const words = query.split(/\s+/).filter(Boolean);
    return releases.flatMap((release) => {
      const changes = matching(release, kind, words);
      return changes ? [{ release, changes }] : [];
    });
  }, [releases, kind, query]);
  const total = (all: readonly { changes?: Changes | undefined }[]) =>
    all.reduce((sum, { changes }) => sum + countOf(changes), 0);

  // The button moves down, and the focus goes to the first one that it has brought.
  useEffect(() => {
    if (shown > first) (list.current?.children[shown - first] as HTMLElement | undefined)?.focus();
  }, [shown, first]);

  return (
    <>
      {/* Without scripts neither could do anything, and every release is in sight. */}
      <div className="mb-12 flex flex-col gap-4 border-border border-b pb-6 noscript:hidden print:hidden @2xl:flex-row @2xl:items-center @2xl:justify-between">
        <ChoiceChips
          aria-label={labels.filter}
          overflow="scroll"
          value={kind ?? "all"}
          onValueChange={(value) =>
            setAddress({ kind: kinds.find((each) => each === value) ?? null })
          }
          className="min-w-0"
        >
          <ChoiceChip value="all">{labels.everything}</ChoiceChip>
          {kinds.map((each) => (
            <ChoiceChip key={each} value={each}>
              {labels.kinds[each]}
            </ChoiceChip>
          ))}
        </ChoiceChips>
        <SearchField
          aria-label={labels.search}
          placeholder={labels.search}
          clearLabel={labels.clear}
          value={q}
          onValueChange={(value) => setAddress({ q: value })}
          className="@2xl:max-w-64"
        />
      </div>
      <p role="status" className="not-empty:-mt-4 not-empty:mb-10 text-muted-foreground text-sm">
        {asked && (found.length > 0 ? labels.found(total(found), total(releases)) : labels.nothing)}
      </p>
      {/* It holds the room below its last entry, which would otherwise run into that above the button. */}
      <ol ref={list} className="flow-root">
        {found.map(({ release, changes }, index) => (
          <Entry
            key={release.id}
            release={release}
            changes={changes}
            query={query}
            newest={release === releases[0]}
            folded={!asked && index >= shown}
            brief={asked}
            locale={locale}
            labels={labels}
          />
        ))}
      </ol>
      {(asked || shown < releases.length) && (
        <div className="mt-10 @5xl:ms-[25%] @5xl:ps-14 print:hidden">
          {asked ? (
            <Button variant="outline" onClick={() => setAddress({ q: "", kind: null })}>
              {labels.reset}
            </Button>
          ) : (
            <Button
              variant="outline"
              className="noscript:hidden"
              onClick={() => setShown(shown + first)}
            >
              {labels.earlier}
            </Button>
          )}
        </div>
      )}
    </>
  );
}
