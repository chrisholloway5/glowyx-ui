import { cn } from "cn";
import type { ComponentType } from "react";
import type { PairingLook } from "./pairing-look";

/** A pairing as a small page: a heading, a text and a line of code. */
export function PairingSpecimen({
  look: { page, code, script, ...look },
  words: Words,
  large,
}: {
  look: PairingLook;
  /** Draws the heading: the visitor's words, or `own`. */
  words?: ComponentType<{ own: string }>;
  /** For its own page, where it has the whole width. */
  large?: true;
}) {
  return (
    <div
      className={cn(
        "flex grow flex-col gap-4 rounded-lg border border-border bg-background p-6 sm:p-8",
        large && "sm:gap-6 sm:p-12",
      )}
    >
      <p
        style={{ fontFamily: look.heading, fontWeight: look.headingWeight }}
        className={cn(
          "wrap-break-word text-balance leading-tight",
          large ? "text-4xl sm:text-6xl" : "text-3xl",
        )}
      >
        {Words ? <Words own={page.title} /> : page.title}
      </p>
      <p
        style={{ fontFamily: look.body }}
        className={cn("leading-7", large && "max-w-prose text-lg leading-8")}
      >
        {page.text}
      </p>
      {script ? (
        <p
          lang={script.lang}
          dir={script.rtl && "rtl"}
          style={{ fontFamily: script.stack }}
          className="wrap-anywhere leading-8"
        >
          {script.text}
        </p>
      ) : null}
      <p
        style={{ fontFamily: look.mono }}
        className="mt-auto border-border border-t pt-4 text-muted-foreground text-sm"
      >
        {code}
      </p>
    </div>
  );
}
