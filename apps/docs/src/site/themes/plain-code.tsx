"use client";

import { codeColorVars } from "../code-colors";
import { CopyButton } from "../copy-button";
import type { ValueRow } from "./theme-show";

const block = (selector: string, rows: readonly (readonly [string, string])[]) =>
  `${selector} {\n${rows.map(([name, value]) => `  --${name}: ${value};`).join("\n")}\n}`;

/** A theme as two plain blocks, for a stylesheet of one's own. Written from the rows that the page has already. */
export const plainTheme = (rows: readonly ValueRow[]) =>
  `${block(
    ":root",
    rows.map(([name, light]) => [name, light]),
  )}\n\n${block(
    ".dark",
    rows.flatMap(([name, , dark]) => (dark === undefined ? [] : [[name, dark] as const])),
  )}`;

/** Those two blocks to copy, without colours of their own: they would weigh more than the rest of the page. */
export function PlainTheme({ rows }: { rows: readonly ValueRow[] }) {
  const code = plainTheme(rows);
  return (
    <div
      style={codeColorVars}
      className="relative rounded-lg border border-border bg-(--shiki-background) pe-11 has-[pre:focus-visible]:ring-[3px] has-[pre:focus-visible]:ring-ring"
    >
      <pre
        // biome-ignore lint/a11y/noNoninteractiveTabindex: lets keyboard users scroll long code
        tabIndex={0}
        className="max-h-96 overflow-auto rounded-s-lg py-3 ps-4 font-mono text-code leading-relaxed focus-visible:outline-hidden"
      >
        <code>{code}</code>
      </pre>
      <CopyButton code={code} />
    </div>
  );
}
