"use client";

import { IconButton } from "glowyx-ui";
import { ArrowLeftIcon, ChevronLeftIcon, ChevronRightIcon, InfoIcon, XIcon } from "lucide-react";
import { type ReactNode, useEffect, useId, useRef } from "react";
import type { Labels } from "./ai-documents-data";
import { type Doubt, paragraphsOf, wordsOn } from "./ai-documents-place";
import type { DocFile, Passage } from "./ai-documents-types";

/** What is open beside the conversation. */
export interface Place {
  file: string;
  /** From 1. */
  page: number;
  /** The passage that led here, with the id of its answer and when that was written. */
  passage?: Passage | undefined;
  /** What isn't right with it, and the page on which it was looked for. */
  doubt?: Doubt | undefined;
  found?: number | undefined;
  answer?: string | undefined;
  since?: number | undefined;
}

export interface ReaderProps {
  file: DocFile;
  place: Place;
  onPage: (page: number) => void;
  onClose: () => void;
  /** Draws a page in another way, as a PDF looks. Without it the page's text is shown. */
  renderPage?:
    | ((file: DocFile, page: number, passage: Passage | undefined) => ReactNode)
    | undefined;
  level: 2 | 3;
  locale: string;
  timeZone: string;
  labels: Labels;
}

/** A page of a file, with the passage marked that an answer stands on, or said that it isn't there. */
export function Reader({
  file,
  place,
  onPage,
  onClose,
  renderPage,
  level,
  locale,
  timeZone,
  labels,
}: ReaderProps) {
  const { page, passage, since, doubt, found } = place;
  const { name, pages = [], changedAt } = file;
  const paper = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const notesId = useId();
  const Heading = `h${level}` as "h2";

  // Somebody who follows a number wants to be at the words, and with a screen reader too.
  // biome-ignore lint/correctness/useExhaustiveDependencies: once for each passage, not for each page
  useEffect(() => {
    const { current: box } = paper;
    const mark = box?.querySelector("mark");
    if (box && mark) {
      const { top } = mark.getBoundingClientRect();
      box.scrollTop += top - box.getBoundingClientRect().top - box.clientHeight / 3;
    }
    (mark ?? heading.current)?.focus({ preventScroll: true });
  }, [file.id, passage]);

  const isItsPage = passage !== undefined && found === page;
  const text = pages[page - 1] ?? "";
  const paragraphs = paragraphsOf(text);
  const marked = isItsPage ? wordsOn(text, passage.quote) : undefined;

  const notes: string[] = [];
  if (isItsPage && since !== undefined && changedAt !== undefined && changedAt > since) {
    const day = new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone });
    notes.push(labels.changed(day.format(changedAt)));
  }
  if (isItsPage && doubt) {
    const named = passage.page ?? page;
    notes.push(
      {
        changed: labels.notThere,
        elsewhere: labels.elsewhere(named, page),
        "no-page": labels.notAPage(named),
        "page-only": labels.pageOnly,
      }[doubt],
    );
  }
  const described = notes.length > 0 ? notesId : undefined;

  return (
    <div className="flex size-full min-h-0 flex-col">
      <div className="flex min-w-0 items-center gap-1 border-border border-b px-2 py-1.5">
        <IconButton
          label={labels.back}
          variant="ghost"
          onClick={onClose}
          className="@min-[56rem]/pane:hidden"
        >
          <ArrowLeftIcon className="rtl:-scale-x-100" />
        </IconButton>
        <Heading
          ref={heading}
          tabIndex={-1}
          aria-describedby={described}
          className="wrap-anywhere m-0 line-clamp-2 min-w-0 flex-1 rounded-sm px-2 font-medium text-sm focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring"
        >
          {name}
        </Heading>
        <IconButton
          label={labels.close}
          variant="ghost"
          onClick={onClose}
          className="@max-[56rem]/pane:hidden"
        >
          <XIcon />
        </IconButton>
      </div>
      <div
        ref={paper}
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain bg-muted/50 p-4"
      >
        <div id={notesId}>
          {notes.map((note) => (
            <p
              key={note}
              className="wrap-anywhere mx-auto mt-0 mb-3 flex max-w-xl items-start gap-2 text-sm"
            >
              <InfoIcon aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
              <span className="min-w-0">{note}</span>
            </p>
          ))}
        </div>
        <div className="wrap-anywhere mx-auto flex max-w-xl flex-col gap-4 rounded-md border border-border bg-card px-6 py-8 text-[0.9375rem]/7 text-card-foreground shadow-sm">
          {renderPage
            ? renderPage(file, page, isItsPage ? passage : undefined)
            : paragraphs.length > 0
              ? paragraphs.map(({ start, text: words }) => (
                  <Paragraph
                    key={start}
                    from={(marked?.start ?? 0) - start}
                    to={(marked?.end ?? 0) - start}
                    notes={described}
                    labels={labels}
                  >
                    {words}
                  </Paragraph>
                ))
              : labels.noText}
        </div>
      </div>
      {pages.length > 1 && (
        <div className="flex items-center justify-center gap-2 border-border border-t px-2 py-1.5 text-sm">
          <IconButton
            label={labels.before}
            size="sm"
            variant="ghost"
            aria-disabled={page <= 1 || undefined}
            onClick={() => page > 1 && onPage(page - 1)}
          >
            <ChevronLeftIcon className="rtl:-scale-x-100" />
          </IconButton>
          <span role="status" className="tabular-nums">
            {labels.page(page, pages.length)}
          </span>
          <IconButton
            label={labels.after}
            size="sm"
            variant="ghost"
            aria-disabled={page >= pages.length || undefined}
            onClick={() => page < pages.length && onPage(page + 1)}
          >
            <ChevronRightIcon className="rtl:-scale-x-100" />
          </IconButton>
        </div>
      )}
    </div>
  );
}

interface ParagraphProps {
  children: string;
  /** Where the passage begins and ends, counted from the first letter here. It can go on over several paragraphs. */
  from: number;
  to: number;
  /** The id of what is said about the passage. */
  notes: string | undefined;
  labels: Labels;
}

function Paragraph({ children, from, to, notes, labels }: ParagraphProps) {
  const [start, end] = [Math.max(0, from), Math.min(children.length, to)];
  if (start >= end) return <p className="m-0 whitespace-pre-line">{children}</p>;
  return (
    <p className="m-0 whitespace-pre-line">
      {children.slice(0, start)}
      <mark
        tabIndex={-1}
        aria-describedby={notes}
        className="box-decoration-clone rounded-xs bg-warning/30 px-0.5 text-inherit focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2 forced-colors:bg-[Mark] forced-colors:text-[MarkText]"
      >
        {from >= 0 && <span className="sr-only">{labels.passage} </span>}
        {children.slice(start, end)}
      </mark>
      {children.slice(end)}
    </p>
  );
}
