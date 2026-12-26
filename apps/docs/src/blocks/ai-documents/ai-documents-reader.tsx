"use client";

import { findText, IconButton } from "glowyx-ui";
import { ArrowLeftIcon, ChevronLeftIcon, ChevronRightIcon, InfoIcon, XIcon } from "lucide-react";
import { type ReactNode, useEffect, useRef } from "react";
import type { Labels } from "./ai-documents-data";
import type { DocFile, Passage } from "./ai-documents-types";

/** What is open beside the conversation. */
export interface Place {
  file: string;
  /** From 1. */
  page: number;
  /** The passage that led here, with the id of its answer and when that was written. */
  passage?: Passage | undefined;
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
  const { page, passage, since } = place;
  const { name, pages = [], changedAt } = file;
  const paper = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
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

  const isItsPage = passage !== undefined && (passage.page ?? page) === page;
  const quote = isItsPage ? passage.quote?.trim() : undefined;
  const paragraphs = (pages[page - 1] ?? "").split(/\n\s*\n/).filter((one) => one.trim());
  const places = paragraphs.map((one) =>
    quote ? findText(one, quote, { terms: "phrase", limit: 1 })[0] : undefined,
  );
  const isMarked = places.some(Boolean);

  const notes: string[] = [];
  if (isItsPage && since !== undefined && changedAt !== undefined && changedAt > since) {
    const day = new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone });
    notes.push(labels.changed(day.format(changedAt)));
  }
  if (isItsPage && !renderPage && paragraphs.length > 0) {
    if (!quote) notes.push(labels.pageOnly);
    else if (!isMarked) notes.push(labels.notThere);
  }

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
        {notes.map((note) => (
          <p
            key={note}
            className="wrap-anywhere mx-auto mt-0 mb-3 flex max-w-xl items-start gap-2 text-sm"
          >
            <InfoIcon aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
            <span className="min-w-0">{note}</span>
          </p>
        ))}
        <div className="wrap-anywhere mx-auto flex max-w-xl flex-col gap-4 rounded-md border border-border bg-card px-6 py-8 text-[0.9375rem]/7 text-card-foreground shadow-sm">
          {renderPage
            ? renderPage(file, page, isItsPage ? passage : undefined)
            : paragraphs.length > 0
              ? Object.entries(paragraphs).map(([key, words]) => (
                  <Paragraph key={key} range={places[Number(key)]} labels={labels}>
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
  range: { start: number; end: number } | undefined;
  labels: Labels;
}

function Paragraph({ children, range, labels }: ParagraphProps) {
  if (!range) return <p className="m-0 whitespace-pre-line">{children}</p>;
  const { start, end } = range;
  return (
    <p className="m-0 whitespace-pre-line">
      {children.slice(0, start)}
      <mark
        tabIndex={-1}
        className="box-decoration-clone rounded-xs bg-warning/30 px-0.5 text-inherit focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2 forced-colors:bg-[Mark] forced-colors:text-[MarkText]"
      >
        <span className="sr-only">{labels.passage} </span>
        {children.slice(start, end)}
      </mark>
      {children.slice(end)}
    </p>
  );
}
