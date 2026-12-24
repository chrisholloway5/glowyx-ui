"use client";

import { cut, type MarkRow, type Measured } from "./contrast-rows.ts";

const words = (name: string) => name.replaceAll("-", " ");

// biome-ignore-start lint/a11y/noRedundantRoles: Safari before 17 drops the roles of a table that CSS doesn't lay out as one
/** The colour on its hardest ground, and beside it the number, which has to be read whatever they are. */
function Tile({ measured: [ratio, mark, ground], edge }: { measured: Measured; edge: boolean }) {
  return (
    <td role="cell" className="w-32 py-1.5 ps-4 @max-2xs:w-auto @max-2xs:ps-0">
      <span className="flex items-center gap-2.5 @max-2xs:flex-wrap @max-2xs:gap-y-1">
        <span
          aria-hidden="true"
          className="flex h-8 w-14 shrink-0 items-center justify-center rounded-md border border-border font-semibold forced-color-adjust-none"
          style={{ background: ground, color: mark }}
        >
          {edge ? <span className="h-2 w-7 rounded-full bg-current" /> : "Aa"}
        </span>
        <span className="tabular-nums">{cut(ratio)}</span>
      </span>
    </td>
  );
}

/** On a phone with large text there is no room for three columns: a mark then stands over its two tiles. */
function Rows({ title, rows, edge }: { title: string; rows: readonly MarkRow[]; edge: boolean }) {
  const row = "@max-2xs:grid @max-2xs:grid-cols-2 @max-2xs:gap-x-4";
  const head = "ps-4 pb-2 text-start font-medium text-muted-foreground @max-2xs:ps-0";
  return (
    <table role="table" className="w-full border-collapse text-sm @max-2xs:block">
      <thead role="rowgroup" className="text-start @max-2xs:block">
        <tr role="row" className={`align-bottom ${row}`}>
          <th
            role="columnheader"
            scope="col"
            className="pb-2 text-start font-semibold text-base @max-2xs:col-span-2"
          >
            {title}
          </th>
          <th role="columnheader" scope="col" className={head}>
            Light
          </th>
          <th role="columnheader" scope="col" className={head}>
            Dark
          </th>
        </tr>
      </thead>
      <tbody role="rowgroup" className="@max-2xs:block">
        {rows.map(({ mark, grounds, light, dark }) => (
          <tr key={mark} role="row" className={`border-border border-t ${row}`}>
            <th
              role="rowheader"
              scope="row"
              className="py-1.5 text-start font-normal @max-2xs:col-span-2"
            >
              <span className="block font-medium first-letter:uppercase">{words(mark)}</span>
              <span className="block text-muted-foreground text-xs">
                on {grounds.map(words).join(", ")}
              </span>
            </th>
            <Tile measured={light} edge={edge} />
            <Tile measured={dark} edge={edge} />
          </tr>
        ))}
      </tbody>
    </table>
  );
}
// biome-ignore-end lint/a11y/noRedundantRoles: Safari before 17 drops the roles of a table that CSS doesn't lay out as one

/** How well a theme's colours stand out, measured, each on the ground where it is hardest to see. */
export function ContrastList({
  texts,
  edges,
}: {
  texts: readonly MarkRow[];
  edges: readonly MarkRow[];
}) {
  return (
    <div className="@container flex flex-col gap-10">
      <Rows title="Words, at least 4.5" rows={texts} edge={false} />
      <Rows title="Edges and charts, at least 3" rows={edges} edge />
    </div>
  );
}
