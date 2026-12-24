"use client";

import { cut, type MarkRow, type Measured } from "./contrast-rows.ts";

const words = (name: string) => name.replaceAll("-", " ");

/** The colour on its hardest ground, and beside it the number, which has to be read whatever they are. */
function Tile({ measured: [ratio, mark, ground], edge }: { measured: Measured; edge: boolean }) {
  return (
    <td className="w-32 py-1.5 ps-4">
      <span className="flex items-center gap-2.5">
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

function Rows({ title, rows, edge }: { title: string; rows: readonly MarkRow[]; edge: boolean }) {
  return (
    <table className="w-full border-collapse text-sm">
      <thead className="text-start">
        <tr className="align-bottom">
          <th scope="col" className="pb-2 text-start font-semibold text-base">
            {title}
          </th>
          <th scope="col" className="ps-4 pb-2 text-start font-medium text-muted-foreground">
            Light
          </th>
          <th scope="col" className="ps-4 pb-2 text-start font-medium text-muted-foreground">
            Dark
          </th>
        </tr>
      </thead>
      <tbody>
        {rows.map(({ mark, grounds, light, dark }) => (
          <tr key={mark} className="border-border border-t">
            <th scope="row" className="py-1.5 text-start font-normal">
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

/** How well a theme's colours stand out, measured, each on the ground where it is hardest to see. */
export function ContrastList({
  texts,
  edges,
}: {
  texts: readonly MarkRow[];
  edges: readonly MarkRow[];
}) {
  return (
    <div className="flex flex-col gap-10">
      <Rows title="Words, at least 4.5" rows={texts} edge={false} />
      <Rows title="Edges and charts, at least 3" rows={edges} edge />
    </div>
  );
}
