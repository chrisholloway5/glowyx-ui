"use client";

import { CopyName } from "./copy-name";
import type { ValueRow } from "./theme-show";

/** One that says all by itself: what another variable has a part in looks different by day and by night. */
const isColour = (value: string) =>
  /^(?:oklch|oklab|#|rgb|hsl|color)/.test(value) && !value.includes("var(");

/** A value with a sample of it, where it is a colour. */
export function Value({ value }: { value: string }) {
  return (
    <span className="flex gap-2">
      {isColour(value) ? (
        <span
          aria-hidden="true"
          className="mt-0.5 size-4 shrink-0 rounded-sm border border-border forced-color-adjust-none"
          style={{ background: value }}
        />
      ) : null}
      <code dir="ltr">{value}</code>
    </span>
  );
}

// biome-ignore-start lint/a11y/noRedundantRoles: Safari before 17 drops the roles of a table that CSS doesn't lay out as one
/** Every variable of a theme with its two values. A click on a name copies it as CSS reads it. */
export function ValueTable({
  rows,
  heads = ["Variable", "Light", "Dark"],
  caption,
}: {
  rows: readonly ValueRow[];
  heads?: readonly [string, string, string];
  caption: string;
}) {
  return (
    <div className="values-box">
      <table role="table" className="values">
        <caption className="sr-only">{caption}</caption>
        <thead role="rowgroup">
          <tr role="row">
            {heads.map((head) => (
              <th key={head} role="columnheader" scope="col">
                {head}
              </th>
            ))}
          </tr>
        </thead>
        <tbody role="rowgroup">
          {rows.map(([name, light, dark = light]) => (
            <tr key={name} role="row">
              <th role="rowheader" scope="row">
                <CopyName code={`var(--${name})`}>{`--${name}`}</CopyName>
              </th>
              <td role="cell" data-head={heads[1]}>
                <Value value={light} />
              </td>
              <td role="cell" data-head={heads[2]}>
                <Value value={dark} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
// biome-ignore-end lint/a11y/noRedundantRoles: Safari before 17 drops the roles of a table that CSS doesn't lay out as one
