"use client";

import { weightName } from "./weights";
import { useWords } from "./words";

/** Every weight of a font below the other, in the visitor's words. */
export function FontWeights({
  weights,
  stack,
  own,
}: {
  weights: readonly number[];
  /** The value for font-family. */
  stack: string;
  own: { text: string; lang?: string | undefined; rtl?: true | undefined };
}) {
  const typed = useWords();
  return (
    <ul className="@container border-border border-t">
      {weights.map((weight) => (
        <li
          key={weight}
          className="grid grid-cols-[minmax(0,1fr)] items-baseline gap-x-6 border-border border-b py-2 @md:grid-cols-[9rem_minmax(0,1fr)]"
        >
          <span className="text-muted-foreground text-sm tabular-nums">
            {weight} {weightName(weight)}
          </span>
          <span
            lang={typed ? undefined : own.lang}
            dir={typed ? "auto" : own.rtl ? "rtl" : undefined}
            style={{ fontFamily: stack, fontWeight: weight }}
            className="wrap-anywhere text-start text-2xl leading-normal"
          >
            {typed || own.text}
          </span>
        </li>
      ))}
    </ul>
  );
}
