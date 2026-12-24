import type { ComponentPropsWithoutRef } from "react";
import { CopyButton } from "./copy-button";

/**
 * The box round highlighted code. The strip for the Copy button is outside the part that scrolls, so
 * no code runs under it.
 */
export function CodeFrame({ children, ...props }: ComponentPropsWithoutRef<"div">) {
  return (
    <div
      {...props}
      className="code-box relative rounded-lg border border-border pe-11 font-mono text-code leading-relaxed has-[pre:focus-visible]:ring-[3px] has-[pre:focus-visible]:ring-ring [&_pre:focus-visible]:outline-hidden [&_pre]:overflow-x-auto [&_pre]:rounded-s-lg [&_pre]:py-3 [&_pre]:ps-4"
    >
      {children}
    </div>
  );
}

/** Code that `highlight` made into HTML, with its Copy button. */
export function CodeBox({ html }: { html: string }) {
  return (
    <CodeFrame>
      {/* biome-ignore lint/security/noDangerouslySetInnerHtml: `highlight` escapes the code, and it is this repo's own */}
      <div dangerouslySetInnerHTML={{ __html: html }} />
      <CopyButton />
    </CodeFrame>
  );
}
