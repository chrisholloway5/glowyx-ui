"use client";

import { idOf } from "./family";
import { fontOf, type LineRow, type LineTables } from "./font-lines";
import { PairingCard, type PairingCardProps } from "./pairing-card";
import type { PairingLook } from "./pairing-look";

/** A pairing as it travels in the page: a list, as a line is. Its fonts are the lines that these have. */
export type PairingRow = readonly [
  /** Without the word "Pairing". */
  name: string,
  description: string,
  headingWeight: number,
  heading: LineRow,
  body: LineRow,
  mono: LineRow,
  /** For a pairing with a font for another script: that font, and a text for it. */
  script: (Omit<NonNullable<PairingLook["script"]>, "stack"> & { font: LineRow }) | null,
];

export interface PairingTables extends LineTables {
  /** What the small pages say, one after the other. */
  pages: readonly PairingLook["page"][];
  codes: readonly string[];
}

function propsOf(row: PairingRow, at: number, tables: PairingTables): PairingCardProps {
  const [name, description, headingWeight, heading, body, mono, other] = row;
  const { pages, codes } = tables;
  const fonts = [heading, body, mono, ...(other ? [other.font] : [])];
  const stack = (font: LineRow) => fontOf(font, tables).stack;
  const id = idOf(`Pairing ${name}`);
  return {
    id,
    title: `${name} Pairing`,
    description,
    href: `/docs/fonts/${id}/`,
    fonts: [...new Set(fonts.map((font) => fontOf(font, tables).id))],
    look: {
      page: pages[at % pages.length] as PairingLook["page"],
      code: codes[at % codes.length] as string,
      heading: stack(heading),
      headingWeight,
      body: stack(body),
      mono: stack(mono),
      ...(other && { script: { ...other, stack: stack(other.font) } }),
    },
  };
}

/** The pairings of the gallery. */
export function PairingCards({
  pairings,
  tables,
}: {
  pairings: readonly PairingRow[];
  tables: PairingTables;
}) {
  return (
    <ul className="grid gap-x-8 gap-y-12 pt-8 lg:grid-cols-2">
      {pairings.map((row, i) => (
        <PairingCard key={row[0]} {...propsOf(row, i, tables)} />
      ))}
    </ul>
  );
}
