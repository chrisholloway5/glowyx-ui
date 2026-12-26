"use client";

import { useElementSize } from "glowyx-ui";
import { useRef } from "react";
import { chatHref } from "@/content/site";
import type { RegisterEntry } from "@/lib/entries";
import { paint } from "@/lib/paint";
import { FollowLink } from "./follow-link";
import { Marks } from "./marks";

/** How high a tab is with the gap below it, in rem: with its words, and with its number alone. */
const HEIGHTS = { words: 3.75, number: 2.5 };

interface QuestionTabsProps {
  chat: string;
  entries: readonly RegisterEntry[];
  /** The id of the question that is read. */
  current: string | null;
  onGo: (id: string) => void;
  onRegister: () => void;
}

/**
 * The tabs of all questions, at the edge of the sheet. As many show as there is room for, around the one that is read,
 * and the others are behind the edges of the pile.
 */
export function QuestionTabs({ chat, entries, current, onGo, onRegister }: QuestionTabsProps) {
  const ref = useRef<HTMLElement>(null);
  const { width = 0, height = 0 } = useElementSize(ref) ?? {};
  const rem =
    typeof document === "undefined"
      ? 16
      : Number.parseFloat(getComputedStyle(document.documentElement).fontSize);
  const hasWords = width > 6 * rem;
  const each = HEIGHTS[hasWords ? "words" : "number"] * rem;
  // Two piles take a tab's room each.
  const all = Math.max(1, Math.floor(height / each));
  const fits = entries.length <= all ? entries.length : Math.max(1, all - 2);
  const at = Math.max(
    0,
    entries.findIndex(({ id }) => id === current),
  );
  const from = Math.max(0, Math.min(at - Math.floor(fits / 2), entries.length - fits));
  const shown = entries.slice(from, from + fits);
  const after = entries.length - from - fits;

  return (
    <nav
      ref={ref}
      aria-label="Questions"
      className="hidden min-h-0 w-12 shrink-0 flex-col items-start pt-3 @2xl/talk:flex @min-[60rem]/talk:w-52 print:hidden!"
    >
      {width > 0 && (
        <>
          <Pile count={from} place={from - 1} words="before" onClick={onRegister} />
          <ol className="flex w-full list-none flex-col p-0" start={from + 1}>
            {shown.map(({ id, number, question, marks }) => {
              const isCurrent = id === entries[at]?.id;
              return (
                <li key={id} style={paint(number - 1)} className="h-10 pb-1 @min-[60rem]/talk:h-15">
                  <FollowLink
                    href={chatHref(chat, id)}
                    aria-current={isCurrent ? "true" : undefined}
                    aria-label={hasWords ? undefined : `${number}. ${question}`}
                    onFollow={() => onGo(id)}
                    className="flex h-full w-[calc(100%-0.75rem)] gap-2 overflow-hidden rounded-e-lg bg-(--paint) px-2 text-ink text-xs leading-tight outline-ring transition-[width] duration-200 ease-out hover:w-full focus-visible:w-full focus-visible:outline-2 focus-visible:outline-offset-2 aria-[current]:w-full motion-reduce:transition-none @max-[60rem]/talk:items-center @max-[60rem]/talk:justify-center @min-[60rem]/talk:px-3 @min-[60rem]/talk:py-1.5 forced-colors:border forced-colors:aria-[current]:border-[Highlight]"
                  >
                    <span className="font-extrabold font-heading text-sm tabular-nums leading-tight">
                      {number}
                    </span>
                    {hasWords && (
                      <span className="min-w-0 flex-1">
                        <span
                          className={
                            isCurrent ? "line-clamp-2 font-bold" : "line-clamp-2 font-medium"
                          }
                        >
                          {question}
                        </span>
                        <span className="mt-0.5 block [&_svg]:size-3">
                          <Marks marks={marks} />
                        </span>
                      </span>
                    )}
                  </FollowLink>
                </li>
              );
            })}
          </ol>
          <Pile count={after} place={from + fits} words="after" onClick={onRegister} />
        </>
      )}
    </nav>
  );
}

interface PileProps {
  count: number;
  /** The question at its top, from 0, for its colour. */
  place: number;
  words: "before" | "after";
  onClick: () => void;
}

/** The questions that there is no room for: the edges of their tabs, and how many they are. */
function Pile({ count, place, words, onClick }: PileProps) {
  if (count === 0) return null;
  const step = words === "before" ? -1 : 1;
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`${count} ${count === 1 ? "question" : "questions"} ${words}: open the register`}
      className={`flex w-[calc(100%-0.75rem)] rounded-e-lg pb-1 font-bold text-ink text-xs outline-ring focus-visible:outline-2 focus-visible:outline-offset-2 ${
        words === "before" ? "flex-col-reverse" : "flex-col"
      }`}
    >
      <span
        style={paint(place)}
        className="flex h-6 w-full items-center rounded-e-md bg-(--paint) px-2 @min-[60rem]/talk:px-3 forced-colors:border"
      >
        {count}
        <span className="@max-[60rem]/talk:hidden">&nbsp;more</span>
      </span>
      {[1, 2].slice(0, count - 1).map((deep) => (
        <span
          key={deep}
          style={{ ...paint(place + step * deep), width: `${100 - deep * 8}%` }}
          className="h-1.5 rounded-e-md bg-(--paint)"
        />
      ))}
    </button>
  );
}
