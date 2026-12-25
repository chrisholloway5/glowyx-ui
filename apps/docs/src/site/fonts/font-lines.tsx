"use client";

import { idOf } from "./family";
import { FontLine, type FontLineProps } from "./font-line";

/**
 * A line as it travels in the page: a list and not an object, because the page has five hundred of
 * them and each would name every part of it again. Its address follows from its title.
 */
export type LineRow = readonly [
  title: string,
  /** What it is, by its place in `classes`. */
  className: number,
  /** The scripts it writes, by their place in `scripts`. */
  scripts: number,
  /** Its place in `stacks`. */
  stack: number,
  /** Its place in `owns`. */
  own: number,
  /** What the letters it is made for weigh. `null` for a font in a hundred files. */
  kb: number | null,
];

/** What many lines have in common. */
export interface LineTables {
  classes: readonly (readonly [id: string, title: string])[];
  /** Fonts that write the same scripts share a list of them. */
  scripts: readonly (readonly string[])[];
  /** What follows a family's name in CSS: the rest of its name, and what stands in for it. */
  stacks: readonly (readonly [suffix: string, fallback: string])[];
  /** What a line says until a visitor types something. */
  owns: readonly { text: string; lang?: string | undefined; rtl?: true | undefined }[];
}

/** The entry's id and the value for font-family of a line. */
export function fontOf([title, , , stack]: LineRow, { stacks }: LineTables) {
  const [suffix = "", fallback = "sans-serif"] = stacks[stack] ?? [];
  return { id: idOf(title), stack: `"${title}${suffix}", ${fallback}` };
}

function propsOf(line: LineRow, tables: LineTables): FontLineProps {
  const [title, className, written, , own, kb] = line;
  const { id, stack } = fontOf(line, tables);
  const [kind = "", kindTitle = ""] = tables.classes[className] ?? [];
  const scripts = tables.scripts[written] ?? [];
  return {
    row: {
      id,
      title,
      family: { class: kind, scripts, ...(kb === null ? { partial: true } : { kb }) },
    },
    href: `/docs/fonts/${id}/`,
    stack,
    facts: `${scripts[0] === "Latin" ? kindTitle : scripts[0]}, ${kb === null ? "in parts" : `${kb} kB`}`,
    own: tables.owns[own] ?? { text: title },
  };
}

/** The lines of the gallery, a list for each group. */
export function FontLines({
  label,
  lines,
  tables,
}: {
  label?: string;
  lines: readonly LineRow[];
  tables: LineTables;
}) {
  return (
    <ul aria-label={label}>
      {lines.map((line) => (
        <FontLine key={line[0]} {...propsOf(line, tables)} />
      ))}
    </ul>
  );
}
