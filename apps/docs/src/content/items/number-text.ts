import type { NumberTextOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const numberTextProps: PropDocs<NumberTextOwnProps> = {
  value: {
    type: "number | bigint | string | null",
    description:
      "The number. A string of digits keeps them all, also where a number would lose some. null, undefined, NaN and a string that is no number show fallback.",
  },
  compact: {
    type: "boolean",
    default: "false",
    description: "Shortens a large number: 1.3M. A screen reader reads it in full.",
  },
  percent: {
    type: "boolean",
    default: "false",
    description: "Writes a fraction as a percentage: 0.42 is 42%.",
  },
  unit: {
    type: "string",
    description:
      'A unit by its name in Intl, such as "kilometer", "celsius" or "kilometer-per-hour". One that Intl doesn\'t know, such as "kWh", is written as it is.',
  },
  bytes: {
    type: '"decimal" | "binary"',
    description:
      "Takes a number of bytes and picks the unit: decimal counts in 1,000 (kB, MB), binary in 1,024 (KiB, MiB).",
  },
  signed: {
    type: "boolean",
    default: "false",
    description: "Writes a plus before what is above zero, for a change.",
  },
  decimals: {
    type: "number | [least, most]",
    description:
      "How many decimals: exactly so many, or from least to most. Default: up to 3, none for percentages, up to 1 for bytes.",
  },
  format: {
    type: "Intl.NumberFormatOptions",
    description:
      "Any other option of Intl.NumberFormat, such as a currency. The props above win over it.",
  },
  locale: {
    type: "Intl.LocalesArgument",
    description: "The language of the number. Default: the visitor's.",
  },
  fallback: {
    type: "ReactNode",
    default: '"–"',
    description: "Shown when there is no number.",
  },
  label: {
    type: "string | null",
    description:
      "What a screen reader reads in place of what is seen. Default: a short number in full, and a unit by its long name. Pass null to have it read what is seen.",
  },
  parts: {
    type: "(parts: Intl.NumberFormatPart[]) => ReactNode",
    description:
      "Draws the number from its parts, to style the decimals, the sign or the unit. A screen reader still reads one number.",
  },
};

export default {
  kind: "component",
  id: "number-text",
  title: "Number Text",
  description: "Writes numbers, percentages, units and file sizes as the reader's language does.",
  category: "typography",
  keywords: [
    "number format",
    "percent",
    "file size",
    "bytes",
    "compact number",
    "unit",
    "intl",
    "locale",
  ],
  imports: ["NumberText"],
  usage:
    "export function Downloads() {\n  return (\n    <p>\n      <NumberText value={1284000} compact /> downloads\n    </p>\n  );\n}",
  examples: [
    "number-text-basic",
    "number-text-table",
    "number-text-sizes",
    "number-text-parts",
    "number-text-languages",
  ],
  exampleTitles: {
    "number-text-table": "In a table",
    "number-text-sizes": "File sizes",
    "number-text-parts": "Small decimals and unit",
  },
  notes: [
    {
      id: "percentages",
      title: "Percentages are fractions",
      text: "`percent` takes 0.42 for 42%, as Intl does. If your data says 42, divide it by 100.",
      code: "<NumberText value={share / 100} percent />",
    },
    {
      id: "language",
      title: "Whose language",
      text: "Without `locale` the server and the first paint write as in `en-US`, and the visitor's own language follows when the page wakes up, so React finds no difference. If your app has one language, pass it: then nothing changes after the paint.",
      code: '<NumberText value={1284.5} locale="de-DE" />',
    },
    {
      id: "cells",
      title: "In a table cell",
      text: "Put it inside the cell and don't `render` it as the cell. It has a reading direction of its own, which would decide the side the cell's text stands on.",
      code: '<TableCell className="text-end">\n  <NumberText value={18420} />\n</TableCell>',
    },
    {
      id: "minus",
      title: "Copying a negative number",
      text: "A negative number has a real minus sign (−), which stands as wide as a plus and is read aloud. Some spreadsheets don't take it for a number when somebody pastes it. Offer a file to download where people do that.",
    },
  ],
  props: [{ component: "NumberText", rows: numberTextProps, inherits: renderNote("span") }],
  variants: {
    axes: {
      style: ["plain", "compact", "percent", "unit", "bytes"],
      signed: [false, true],
    },
  },
  accessibility:
    'A span of text. Where it shows 1.3M or 12 km, a screen reader reads "1,284,000" and "12 kilometers" instead. The dash for a missing number is often not read, so pass words such as "Not measured" as `fallback` where that matters. It announces nothing when it changes.',
} as const satisfies Item;
