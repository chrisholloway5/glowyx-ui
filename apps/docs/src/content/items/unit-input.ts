import type { UnitInputOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { fieldVariantRow } from "../shared/field-variants.ts";
import type { PropDocs } from "../types.ts";

const rows: PropDocs<UnitInputOwnProps> = {
  units: {
    type: "UnitDefinition[]",
    description:
      "Required. The units to choose from: a set of unitSets, a part of one, or your own. One alone stands there as text.",
  },
  value: {
    type: "{ amount: number | null; unit: string }",
    description:
      "The amount and its unit, when you control them. amount is null while nothing is there, or nothing that can be read.",
  },
  defaultValue: {
    type: "{ amount: number | null; unit: string }",
    description:
      "What stands there at the start, and after a reset of the form. Default: nothing, in the first unit.",
  },
  onValueChange: {
    type: "(value, details) => void",
    description:
      "Runs when the amount or the unit changes. details has the reason, such as input-change or unit-change, and the event.",
  },
  unitChange: {
    type: '"convert" | "keep"',
    default: '"convert"',
    description: "What another unit does with the amount: 1 kg becomes 1000 g, or 1 g.",
  },
  min: {
    type: "number",
    description: "The least, in the first unit. In the others it is converted.",
  },
  max: {
    type: "number",
    description: "The most, in the first unit. In the others it is converted.",
  },
  step: {
    type: "number | Record<string, number>",
    default: "1",
    description: "What an arrow key adds: a number, or one for each unit, as { kg: 0.5, g: 100 }.",
  },
  decimals: {
    type: "number",
    description:
      "The most digits after the point. Default: as many as people type, and the unit's own for what is converted.",
  },
  steppers: { type: "boolean", default: "false", description: "Shows a minus and a plus button." },
  names: {
    type: "[amount: string, unit: string]",
    description:
      "The names of the amount and the unit in the form's data. The name of a Field around it is the amount's.",
  },
  locale: {
    type: "Intl.LocalesArgument",
    default: "the visitor's",
    description: "The language of the numbers and the units.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "The height, the same as Button's: 32, 40 or 44 pixels.",
  },
  variant: fieldVariantRow,
  labels: {
    type: "{ unit, increase, decrease, min, max, unreadable }",
    description:
      'The words, for another language. min and max get the limit with its unit, as in "Enter at most 30 kg."; unreadable gets an example.',
  },
  className: { type: "string", description: "Styles the frame." },
};

export default {
  kind: "component",
  id: "unit-input",
  title: "Unit Input",
  description: "A number with its unit: weight, length, storage or time, converted when asked.",
  category: "forms",
  keywords: ["measurement", "weight", "length", "convert", "quantity", "kilograms", "dimension"],
  imports: ["Field", "FieldError", "FieldLabel", "UnitInput", "unitSets"],
  usage:
    'export function ParcelWeight() {\n  return (\n    <Field name="weight">\n      <FieldLabel>Weight</FieldLabel>\n      <UnitInput units={unitSets.mass} names={["weight", "weightUnit"]} max={30} />\n      <FieldError />\n    </Field>\n  );\n}',
  examples: [
    "unit-input-weight",
    "unit-input-typed",
    "unit-input-fixed",
    "unit-input-storage",
    "unit-input-limits",
  ],
  exampleTitles: {
    "unit-input-weight": "Converted",
    "unit-input-typed": "The unit typed too",
    "unit-input-fixed": "One unit",
    "unit-input-storage": "A number that stays",
    "unit-input-limits": "With a limit, in a form",
  },
  size: {
    limit: 3700,
    why: "It reads units out of the text, carries the amount and its limits from one unit to another, and is a whole form control.",
  },
  notes: [
    {
      id: "convert",
      title: "Convert or keep",
      text: 'Convert where people look at one thing in two units, such as the weight of a parcel. Keep the number, with `unitChange="keep"`, where they set something and only correct the unit: whoever changes 50 MB to GB means 50. Going back to the first unit gives the first number again, not a rounded one.',
    },
    {
      id: "units",
      title: "Units",
      text: "`unitSets` has mass, length, area, volume, storage, storageBinary, duration and temperature. Leave out with `filter` what you don't need: the first one that stays is the one that `min` and `max` are given in. Storage counts in thousands (MB) and storageBinary in 1,024 (MiB). Gallons and fluid ounces are American. For a unit of your own, `factor` says how much of the base unit it is.",
      code: 'const packs = [\n  { value: "bottle", label: { one: "bottle", other: "bottles" }, short: "btl" },\n  { value: "crate", label: { one: "crate", other: "crates" }, short: "crt", factor: 12 },\n];\n\n<UnitInput aria-label="Quantity" units={packs} decimals={2} />',
    },
    {
      id: "typing",
      title: "What people can type",
      text: 'A number the way their language writes it, alone or with a unit: "2.5 lb", "180cm", "6 feet". The unit then moves into the list. A text that can\'t be read stays there, so that it can be mended, and the form isn\'t sent with it. Feet and inches in one, as in 5\'11", can\'t be read.',
    },
    {
      id: "server",
      title: "On a server",
      text: "The form's data has two entries, a number with a point and the unit's `value`. `convertUnit` brings them to one unit there, and `formatUnit` writes an amount for reading. A limit is rounded in each unit as amounts are, so 66.14 lb pass for at most 30 kg: leave that much room when you check again.",
      code: 'const [kg, , , , lb] = unitSets.mass;\n\nconvertUnit(10, lb, kg); // 4.5359237\nformatUnit(4.5359237, kg, "en-US"); // "4.536 kg"',
    },
  ],
  props: [
    {
      component: "UnitInput",
      rows,
      inherits: {
        text: "Every other attribute but type and name goes to the input, and so does ref. See",
        label: "the input on MDN",
        href: "https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/input/text",
      },
    },
  ],
  variants: {
    axes: {
      size: ["sm", "md", "lg"],
      variant: ["outline", "soft", "plain"],
      unit: ["fixed", "select"],
      steppers: ["no", "yes"],
      state: ["default", "filled", "invalid", "disabled", "read-only"],
    },
    except: [
      {
        when: { variant: ["plain"], steppers: ["yes"] },
        why: "In a table's cell the arrow keys do, and the buttons would be a crowd.",
      },
      {
        when: { steppers: ["yes"], state: ["read-only"] },
        why: "What can't be changed has no buttons.",
      },
    ],
  },
  keyboard: [
    { keys: "Tab", action: "Moves from the number to the unit." },
    { keys: "Arrow up, Arrow down", action: "In the number, one step more or less." },
    {
      keys: "Page up, Page down, or Shift with the arrows",
      action: "Ten steps more or less.",
    },
    {
      keys: "Enter, Space or Arrow down",
      action: "On the unit, opens the list. A letter goes to the next unit that begins with it.",
    },
  ],
  accessibility:
    'A spin button for the number and a list for the unit, in one group that has the name of the label. The unit is read with the number, in full: "kilograms" and not "kg". What a conversion or a press on plus gives is read aloud. The minus and plus buttons aren\'t in the order of the Tab key, since the arrow keys do the same.',
  motion: "The list fades and scales in over 150 ms; with reduced motion it appears at once.",
} as const satisfies Item;
