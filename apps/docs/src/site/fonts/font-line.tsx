"use client";

import { cn } from "cn";
import { Fragment, useEffect, useLayoutEffect, useRef } from "react";
import { TextLink } from "../prose";
import { useFace } from "./faced";
import { type Row, useGallery } from "./gallery-context";
import { useNear } from "./near";
import { missingSigns } from "./signs";

export interface FontLineProps {
  row: Row & Required<Pick<Row, "family">>;
  href: string;
  /** The value for font-family. */
  stack: string;
  /** "Sans, 47 kB" */
  facts: string;
  /** What it says until a visitor types something. */
  own: { text: string; lang?: string | undefined; rtl?: true | undefined };
  /** The site has only the files that our own texts need: the whole font has thousands of signs. */
  partial?: true | undefined;
}

/** The words, with what the font can't write in grey: there the next font in line stands in. */
function Marked({ text, missing }: { text: string; missing: readonly string[] }) {
  if (missing.length === 0) return text;
  const lacks = new Set(missing);
  const parts: { text: string; lacks: boolean }[] = [];
  for (const sign of text.normalize("NFC")) {
    const last = parts.at(-1);
    if (last && last.lacks === lacks.has(sign)) last.text += sign;
    else parts.push({ text: sign, lacks: lacks.has(sign) });
  }
  return parts.map((part, i) =>
    part.lacks ? (
      // biome-ignore lint/suspicious/noArrayIndexKey: parts of a text have no other name
      <span key={i} className="text-muted-foreground/60">
        {part.text}
      </span>
    ) : (
      // biome-ignore lint/suspicious/noArrayIndexKey: parts of a text have no other name
      <Fragment key={i}>{part.text}</Fragment>
    ),
  );
}

let pen: CanvasRenderingContext2D | null | undefined;

/** How much smaller a text has to be so that its signs stay in their row: Nastaliq hangs far below its line. */
export function shrinkOf(
  { baseline, up, down, height }: Record<"baseline" | "up" | "down" | "height", number>,
  room = 8,
) {
  const above = up - baseline;
  return Math.max(1, (baseline + down) / (height + room), above > 0 ? above / room : 1);
}

/** The same for a line on the page, which has its font. */
function tooHigh(element: HTMLElement, words: string) {
  pen ??= document.createElement("canvas").getContext("2d");
  if (!pen) return 1;
  const { fontFamily, fontSize, fontWeight, direction } = getComputedStyle(element);
  pen.font = `${fontWeight} ${fontSize} ${fontFamily}`;
  pen.direction = direction === "rtl" ? "rtl" : "ltr";
  const size = pen.measureText(words);
  const { fontBoundingBoxAscent: ascent, fontBoundingBoxDescent: descent } = size;
  const height = element.clientHeight;
  return shrinkOf({
    baseline: (height - ascent - descent) / 2 + ascent,
    up: size.actualBoundingBoxAscent,
    down: size.actualBoundingBoxDescent,
    height,
  });
}

const SHOWN = 6;
const listOf = (signs: readonly string[]) =>
  signs.length > SHOWN ? `${signs.slice(0, SHOWN).join(" ")} …` : signs.join(" ");

/** One font of the gallery, in the visitor's words. Its height is known before the font is. */
export function FontLine({ row, href, stack, facts, own, partial }: FontLineProps) {
  const { text, signs, shown, fit, rows, tell } = useGallery();
  const line = useRef<HTMLLIElement>(null);
  const sample = useRef<HTMLSpanElement>(null);
  const near = useNear(line);
  const words = text || own.text;
  const state = useFace(row.id, words, near);
  const known = text ? signs?.get(row.id) : undefined;
  const missing = known ? missingSigns(known, text) : [];

  // biome-ignore lint/correctness/useExhaustiveDependencies: a row stays what it is
  useEffect(() => tell(row), [tell]);

  // A wide or a high font gets smaller until its words fit, so that every line can be read whole.
  // biome-ignore lint/correctness/useExhaustiveDependencies: measured again when one of these changes
  useLayoutEffect(() => {
    const element = sample.current;
    if (!element) return;
    element.style.fontSize = "";
    if (state !== "ready" || rows > 1) return;
    const wide = element.scrollWidth / element.clientWidth;
    const over = Math.max(wide > 1 ? wide * 1.01 : 1, tooHigh(element, words));
    if (over > 1) element.style.fontSize = `calc(var(--line) / ${over.toFixed(3)})`;
  }, [state, words, fit, rows]);

  return (
    <li
      ref={line}
      hidden={shown !== null && !shown.has(row.id)}
      className="relative grid grid-cols-[minmax(0,1fr)] gap-x-8 gap-y-1 border-border border-b py-3 hover:bg-muted/40 has-[a:focus-visible]:ring-[3px] has-[a:focus-visible]:ring-ring @2xl:grid-cols-[11rem_minmax(0,1fr)] @2xl:items-center"
    >
      <div className="flex flex-wrap items-baseline gap-x-3 text-sm @2xl:flex-col">
        <TextLink
          href={text ? `${href}?text=${encodeURIComponent(text)}` : href}
          className="font-medium text-foreground no-underline after:absolute after:inset-0 hover:underline focus-visible:ring-0"
        >
          {row.title}
        </TextLink>
        <span className="text-muted-foreground tabular-nums">
          {state === "failed" ? "Couldn't be loaded" : facts}
        </span>
        {missing.length > 0 ? (
          <span className="font-medium">
            {partial ? "Only a part of it is here" : `Has no ${listOf(missing)}`}
          </span>
        ) : null}
      </div>
      <span
        ref={sample}
        data-sample=""
        lang={text ? undefined : own.lang}
        dir={text ? "auto" : own.rtl ? "rtl" : undefined}
        style={{ fontFamily: stack }}
        className={cn(
          "block h-[calc(var(--line)*1.35*var(--rows))] overflow-x-clip text-start text-[length:var(--line)] leading-[1.35] motion-safe:transition-colors",
          rows > 1 ? "wrap-anywhere" : "whitespace-nowrap",
          state === "ready" ? "text-foreground" : "text-muted-foreground",
        )}
      >
        <Marked text={words} missing={missing} />
      </span>
    </li>
  );
}
