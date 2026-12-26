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
    <div dir="ltr" className={cn("code code-box bg-muted", copy && "pe-11", className)}>
      <pre
        // biome-ignore lint/a11y/noNoninteractiveTabindex: lets keyboard users scroll long lines
        tabIndex={0}
        // biome-ignore lint/security/noDangerouslySetInnerHtml: htmlOf escapes the code; the source is this repo's own files
        dangerouslySetInnerHTML={{ __html: html }}
      />
      {copy}
    </div>
  );
}
