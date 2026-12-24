import { cn } from "cn";
import type { ReactNode } from "react";
import { CopyButton } from "../copy-button";

/** Coloured code in its box, with a Copy button. `html` comes from `htmlOf`. For server and client files. */
export function CodeBox({
  html,
  copy = <CopyButton />,
  className,
}: {
  html: string;
  /** Something else in the place of the button, or `null` where one stands beside the box. */
  copy?: ReactNode;
  className?: string;
}) {
  return (
    // The strip for the Copy button is outside the part that scrolls, so no code runs under it.
    <div
      dir="ltr"
      className={cn(
        "code relative min-w-0 rounded-lg border border-border bg-muted has-[pre:focus-visible]:ring-[3px] has-[pre:focus-visible]:ring-ring",
        copy && "pe-11",
        className,
      )}
    >
      <pre
        // biome-ignore lint/a11y/noNoninteractiveTabindex: lets keyboard users scroll long lines
        tabIndex={0}
        // On a phone lines wrap, so that nothing is hidden at their ends.
        className="overflow-x-auto rounded-s-lg py-3 ps-4 font-mono text-code leading-relaxed focus-visible:outline-hidden max-sm:whitespace-pre-wrap max-sm:wrap-anywhere"
        // biome-ignore lint/security/noDangerouslySetInnerHtml: htmlOf escapes the code; the source is this repo's own files
        dangerouslySetInnerHTML={{ __html: html }}
      />
      {copy}
    </div>
  );
}
