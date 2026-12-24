"use client";

import { cn } from "cn";
import { useEffect, useLayoutEffect, useRef } from "react";
import { TextLink } from "../prose";
import { useFace } from "./faced";
import { fitLine } from "./fit";
import { type Row, useGallery } from "./gallery-context";
import { useNear } from "./near";
import { withWords } from "./words";

export interface FontLineProps {
  row: Row & Required<Pick<Row, "family">>;
  href: string;
  /** The value for font-family. */
  stack: string;
  /** "Sans, 47 kB" */
  facts: string;
  /** What it says until a visitor types something. */
  own: { text: string; lang?: string | undefined; rtl?: true | undefined };
}

/** The words, with what the font can't write in grey and underlined: there the next font in line stands in. */
function Marked({ text, missing }: { text: string; missing: readonly string[] }) {
  if (missing.length === 0) return text;
  const lacks = new Set(missing);
  const parts: { text: string; lacks: boolean }[] = [];
  for (const sign of text.normalize("NFC")) {
    const last = parts.at(-1);
    if (last && last.lacks === lacks.has(sign)) last.text += sign;
    else parts.push({ text: sign, lacks: lacks.has(sign) });
  }
  return parts.map((part, i) => (
    <span
      // biome-ignore lint/suspicious/noArrayIndexKey: parts of a text have no other name
      key={i}
      className={
        part.lacks
          ? "text-muted-foreground underline decoration-1 decoration-dotted underline-offset-[0.2em]"
          : undefined
      }
    >
      {part.text}
    </span>
  ));
}

const SHOWN = 6;
const listOf = (signs: readonly string[]) =>
  signs.length > SHOWN ? `${signs.slice(0, SHOWN).join(" ")} …` : signs.join(" ");

/** One font of the gallery, in the visitor's words. Its height is known before the font is. */
export function FontLine({ row, href, stack, facts, own }: FontLineProps) {
  const { text, missing: lacking, weight, shown, fit, rows, tell } = useGallery();
  const line = useRef<HTMLLIElement>(null);
  const sample = useRef<HTMLSpanElement>(null);
  const { here, near } = useNear(line);
  const words = text || own.text;
  const { state, weight: drawn } = useFace(row.id, words, near, weight);
  const missing = lacking?.get(row.id) ?? [];

  // biome-ignore lint/correctness/useExhaustiveDependencies: a row stays what it is
  useEffect(() => tell(row), [tell]);

  // A wide or a high font gets smaller until its words fit, so that every line can be read whole.
  // biome-ignore lint/correctness/useExhaustiveDependencies: measured again when one of these changes
  useLayoutEffect(() => {
    const element = sample.current;
    // One that nobody sees is measured when it comes near: 130 fonts at once would hold up the typing.
    if (!element || !here) return;
    if (state === "ready" && rows === 1) fitLine(element, words);
    else element.style.fontSize = "";
  }, [here, state, drawn, words, fit, rows]);

  return (
    <li
      ref={line}
      hidden={shown !== null && !shown.has(row.id)}
      className="font-line relative grid grid-cols-[minmax(0,1fr)] gap-x-8 gap-y-1 border-border border-b py-3 hover:bg-muted/40 has-[a:focus-visible]:ring-[3px] has-[a:focus-visible]:ring-ring @2xl:grid-cols-[11rem_minmax(0,1fr)] @2xl:items-center"
    >
      <div className="flex flex-wrap items-baseline gap-x-3 text-sm @2xl:flex-col">
        <TextLink
          href={withWords(href, text)}
          className="font-line-link font-medium text-foreground no-underline after:absolute after:inset-0 hover:underline focus-visible:ring-0"
        >
          {row.title}
        </TextLink>
        <span className="text-muted-foreground tabular-nums">
          {state === "failed" ? "Couldn't be loaded" : facts}
        </span>
        {missing.length > 0 ? (
          <span className="font-medium">
            {row.family.partial ? "Only a part of it is here" : `Has no ${listOf(missing)}`}
          </span>
        ) : null}
      </div>
      <span
        ref={sample}
        data-sample=""
        lang={text ? undefined : own.lang}
        dir={text ? "auto" : own.rtl ? "rtl" : undefined}
        style={{ fontFamily: stack, fontWeight: drawn, fontSynthesis: "none" }}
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
