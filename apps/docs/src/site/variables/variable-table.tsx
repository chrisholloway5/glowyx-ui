"use client";

import type { CSSProperties } from "react";
import { SiteLink } from "../site-link";
import { CopyName } from "../themes/copy-name";
import { Value } from "../themes/value-table";
import type { VariablePart, VariableRow } from "./rows.ts";
import { Sample } from "./sample";
import { useNow } from "./use-now";

const Same = () => <span className="text-muted-foreground">same</span>;

// biome-ignore-start lint/a11y/noRedundantRoles: Safari before 17 drops the roles of a table that CSS doesn't lay out as one
function Row({
  row,
  now,
  modes,
  plain,
  prefix,
}: {
  row: VariableRow;
  now: string | undefined;
  modes: boolean;
  /** The name says it all, under a heading that is the sample. */
  plain: boolean;
  prefix: string;
}) {
  const [name, , what, light, dark, wireframe, wireframeDark] = row;
  return (
    <tr role="row" id={prefix + name}>
      <th role="rowheader" scope="row">
        <span className="var-name">
          {plain ? null : <Sample row={row} />}
          <span className="flex min-w-0 flex-col gap-0.5">
            <CopyName code={`var(--${name})`}>{`--${name}`}</CopyName>
            {plain ? null : <span className="text-muted-foreground">{what}</span>}
            {now ? (
              <span>
                Here now <code>{now}</code>
              </span>
            ) : null}
          </span>
        </span>
      </th>
      <td role="cell" data-head={modes ? "Light" : "Value"}>
        <Value value={light} />
      </td>
      {modes ? (
        <>
          <td role="cell" data-head="Dark">
            {dark ? <Value value={dark} /> : <Same />}
          </td>
          <td role="cell" data-head="Wireframe">
            <span className="flex flex-col">
              {wireframe || wireframeDark ? <Value value={wireframe || light} /> : <Same />}
              {wireframeDark ? <Value value={wireframeDark} /> : null}
            </span>
          </td>
        </>
      ) : null}
    </tr>
  );
}

/** One part of a group: each variable with what it is for, a sample of it, and its value in each mode. */
function VariableTable({
  part,
  title,
  prefix,
}: {
  part: VariablePart;
  title: string;
  prefix: string;
}) {
  const { rows } = part;
  const now = useNow(rows);
  const modes = rows.some(([, , , , dark, wireframe]) => dark || wireframe);
  return (
    <div className={modes ? "values-box" : "values-box values-short"}>
      <table role="table" className="values" data-modes={modes}>
        <caption className="sr-only">{part.title || title}</caption>
        <thead role="rowgroup">
          <tr role="row">
            {(modes ? ["Variable", "Light", "Dark", "Wireframe"] : ["Variable", "Value"]).map(
              (head) => (
                <th key={head} role="columnheader" scope="col">
                  {head}
                </th>
              ),
            )}
          </tr>
        </thead>
        <tbody role="rowgroup">
          {rows.map((row) => (
            <Row
              key={row[0]}
              row={row}
              now={now[row[0]]}
              modes={modes}
              plain={!!part.style}
              prefix={prefix}
            />
          ))}
        </tbody>
      </table>
    </div>
  );
}
// biome-ignore-end lint/a11y/noRedundantRoles: Safari before 17 drops the roles of a table that CSS doesn't lay out as one

/** A text style, from the variables it lists. The page itself may be without the type scale. */
export function styleOf({ style, rows }: VariablePart): CSSProperties | undefined {
  if (!style) return undefined;
  const get = (trait: string) => {
    const name = `${style}-${trait}`;
    return `var(--${name}, ${rows.find(([own]) => own === name)?.[3] ?? "inherit"})`;
  };
  return {
    fontSize: get("size"),
    lineHeight: get("line"),
    letterSpacing: get("spacing"),
    fontWeight: get("weight"),
    ...(style.endsWith("-code") && { fontFamily: "var(--font-mono)" }),
  };
}

/** The parts of a group. Several stand under a heading each: a text style drawn in itself, a piece with a link to its page. */
export function VariableParts({
  title,
  parts,
  level = 2,
  prefix = "",
}: {
  title: string;
  parts: readonly VariablePart[];
  level?: 2 | 3;
  /** Before each id, where the same variables may stand on the page twice. */
  prefix?: string;
}) {
  const [only] = parts;
  if (parts.length === 1 && only && !only.title) {
    return <VariableTable part={only} title={title} prefix={prefix} />;
  }
  const Heading = `h${level}` as const;
  return (
    <div className="var-parts" data-styles={parts.some(({ style }) => style)}>
      {parts.map((part) => (
        <section
          key={part.id}
          aria-labelledby={prefix + part.id}
          className="flex min-w-0 flex-col gap-3"
        >
          <Heading
            id={prefix + part.id}
            className={part.style ? "wrap-break-word" : "font-semibold text-lg"}
            style={styleOf(part)}
          >
            {part.href ? (
              <SiteLink
                href={part.href}
                className="rounded-sm underline-offset-4 focus-visible:outline-hidden hover:underline focus-visible:ring-[3px] focus-visible:ring-ring"
              >
                {part.title}
              </SiteLink>
            ) : (
              part.title
            )}
          </Heading>
          <VariableTable part={part} title={title} prefix={prefix} />
        </section>
      ))}
    </div>
  );
}
