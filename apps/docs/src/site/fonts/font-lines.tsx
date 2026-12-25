"use client";

import { FontLine, type FontLineProps } from "./font-line";
import type { FontClass } from "./order";

/**
 * A line as it travels in the page: a list and not an object, because the page has five hundred of
 * them and each would name every part of it again.
 */
export type LineRow = readonly [
  /** The entry's id without "font-". */
  name: string,
  title: string,
  className: FontClass,
  /** Its scripts, by their place in `scripts`. */
  scripts: readonly number[],
  /** Its place in `stacks`. */
  stack: number,
  /** Its place in `owns`. */
  own: number,
  /** What the letters it is made for weigh. `null` for a font in a hundred files. */
  kb: number | null,
];

/** What many lines have in common. */
export interface LineTables {
  classes: Readonly<Record<FontClass, string>>;
  scripts: readonly string[];
  /** What follows a family's name in CSS: the rest of its name, and what stands in for it. */
  stacks: readonly (readonly [suffix: string, fallback: string])[];
  /** What a line says until a visitor types something. */
  owns: readonly { text: string; lang?: string | undefined; rtl?: true | undefined }[];
}

function propsOf(row: LineRow, { classes, scripts, stacks, owns }: LineTables): FontLineProps {
  const [name, title, className, written, stack, own, kb] = row;
  const [suffix = "", fallback = "sans-serif"] = stacks[stack] ?? [];
  const all = written.map((at) => scripts[at] ?? "");
  const id = `font-${name}`;
  return {
    row: {
      id,
      title,
      family: {
        class: className,
        scripts: all,
        ...(kb === null ? { partial: true } : { kb }),
      },
    },
    href: `/docs/fonts/${id}/`,
    stack: `"${title}${suffix}", ${fallback}`,
    facts: `${all[0] === "Latin" ? classes[className] : all[0]}, ${kb === null ? "in parts" : `${kb} kB`}`,
    own: owns[own] ?? { text: title },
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
