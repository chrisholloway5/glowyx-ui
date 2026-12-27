"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import { SiteLink } from "../site-link";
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

/**
 * One font of the gallery, in the visitor's words. Its height is known before the font is. What it looks
 * like stands in app/styles/fonts.css: as classes on every line it would weigh more than all else here.
 */
export function FontLine({ row, href, stack, facts, own }: FontLineProps) {
  const { text, missing: lacking, weight, shown, fit, rows, tell } = useGallery();
  const line = useRef<HTMLLIElement>(null);
  const sample = useRef<HTMLSpanElement>(null);
  const { here, near } = useNear(line);
  const words = text || own.text;
  // The page comes without them: no font is there before there is script, and five hundred names weigh a lot.
  const family = here || near ? { fontFamily: stack } : undefined;
  const { state, weight: drawn } = useFace(row.id, words, near, weight);
  const missing = lacking?.get(row.id) ?? [];

  // biome-ignore lint/correctness/useExhaustiveDependencies: a row stays what it is
  useEffect(() => tell(row), [tell]);

  // A wide or a high font gets smaller until its words fit, so that every line can be read whole.
  // biome-ignore lint/correctness/useExhaustiveDependencies: measured again when one of these changes
  useLayoutEffect(() => {
    const element = sample.current;
    // One that nobody sees is measured when it comes near: all at once would hold up the typing.
    if (!element || !here) return;
    if (state === "ready" && rows === 1) fitLine(element, words);
    else element.style.fontSize = "";
  }, [here, state, drawn, words, fit, rows]);

  return (
    <li ref={line} hidden={shown !== null && !shown.has(row.id)} className="font-line">
      <div>
        <SiteLink href={withWords(href, text)}>{row.title}</SiteLink>
        <span>{state === "failed" ? "Couldn't be loaded" : facts}</span>
        {missing.length > 0 ? (
          <strong>
            {row.family.partial ? "Only a part of it is here" : `Has no ${listOf(missing)}`}
          </strong>
        ) : null}
      </div>
      <span
        ref={sample}
        data-sample=""
        data-ready={state === "ready" ? "" : undefined}
        data-wraps={rows > 1 ? "" : undefined}
        lang={text ? undefined : own.lang}
        dir={text ? "auto" : own.rtl ? "rtl" : undefined}
        style={drawn === 400 ? family : { ...family, fontWeight: drawn }}
      >
        <Marked text={words} missing={missing} />
      </span>
    </li>
  );
}
