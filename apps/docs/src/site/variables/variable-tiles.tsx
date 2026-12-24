"use client";

import { SiteLink } from "../site-link";
import type { VariableGroup, VariableRow } from "./rows.ts";
import { Sample } from "./sample";
import { styleOf } from "./variable-table";

/** With more colours than this a group is shown as a field of them, without their names. */
const NAMED = 48;
/** How many of a group's plain values stand here. */
const LISTED = 12;

const ring =
  "rounded-lg focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

/** A fill with the colour of the text on it, which has no tile of its own. */
function pairsOf(rows: readonly VariableRow[]) {
  const byName = new Map(rows.map((row) => [row[0], row]));
  const inkOf = (name: string) => (name === "background" ? "foreground" : `${name}-foreground`);
  const inks = new Set(rows.map(([name]) => inkOf(name)));
  return rows
    .filter(([name]) => !inks.has(name))
    .map((row) => ({ row, ink: byName.get(inkOf(row[0])) }));
}

/** A variable's colour, with its value for when nobody sets it: many are only there to be set. */
const colourOf = ([name, , , light]: VariableRow) => `var(--${name}, ${light})`;

function Colours({ rows, to }: { rows: readonly VariableRow[]; to: string }) {
  const named = rows.length <= NAMED;
  return (
    <ul className="var-tiles" data-named={named}>
      {pairsOf(rows).map(({ row, ink }) => {
        const [name] = row;
        return (
          <li key={name}>
            <SiteLink
              href={`${to}#${name}`}
              className={ring}
              {...(!named && { "aria-label": name })}
            >
              <span
                aria-hidden="true"
                className="var-tile"
                style={{ background: colourOf(row), ...(ink && { color: colourOf(ink) }) }}
              >
                {ink ? "Aa" : null}
              </span>
              {named ? <span className="var-tile-name">{name}</span> : null}
            </SiteLink>
          </li>
        );
      })}
    </ul>
  );
}

/** What a group holds, seen at a glance. Each thing leads to its row on the group's page. */
export function VariableTiles({ group: { id, parts } }: { group: VariableGroup }) {
  const to = `/docs/variables/${id}/`;
  const rows = parts.flatMap((part) => part.rows);
  const line = `${ring} underline-offset-4 hover:underline`;
  if (parts.some(({ style }) => style)) {
    return (
      <ul className="flex flex-wrap items-baseline gap-x-8 gap-y-4 wrap-break-word">
        {parts.map((part) => (
          <li key={part.id} className="max-w-full" style={styleOf(part)}>
            <SiteLink href={`${to}#${part.id}`} className={line}>
              {part.title}
            </SiteLink>
          </li>
        ))}
      </ul>
    );
  }
  if (parts.some(({ title }) => title)) {
    return (
      <ul className="flex flex-wrap gap-x-6 gap-y-2">
        {parts.map((part) => (
          <li key={part.id}>
            <SiteLink href={`${to}#${part.id}`} className={line}>
              {part.title}
            </SiteLink>{" "}
            <span className="text-muted-foreground text-sm tabular-nums">{part.rows.length}</span>
          </li>
        ))}
      </ul>
    );
  }
  if (rows.every(([, type]) => type === "color")) return <Colours rows={rows} to={to} />;
  return (
    <ul className="grid grid-cols-1 gap-x-8 gap-y-3 sm:grid-cols-2 xl:grid-cols-3">
      {rows.slice(0, LISTED).map((row) => (
        <li key={row[0]}>
          <SiteLink href={`${to}#${row[0]}`} className={`${ring} var-name items-center`}>
            <Sample row={row} />
            <span dir="ltr" className="flex min-w-0 flex-col font-mono text-code">
              --{row[0]}
              <span className="truncate text-muted-foreground">{row[3]}</span>
            </span>
          </SiteLink>
        </li>
      ))}
    </ul>
  );
}
