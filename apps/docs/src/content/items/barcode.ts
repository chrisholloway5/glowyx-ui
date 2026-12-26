import type { BarcodeOwnProps, EncodedBarcode } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const formats = '"code-128" | "ean-13" | "ean-8" | "upc-a" | "code-39" | "itf-14"';

const barcodeRows: PropDocs<BarcodeOwnProps> = {
  value: {
    type: "string",
    description:
      "The number or the text. A product's number gets its check digit when it has none, and may have spaces and hyphens between its digits. Required.",
  },
  label: {
    type: "string",
    description:
      'What it is, for people who can\'t see it, such as "Parcel number". A screen reader reads the value after it. Required.',
  },
  format: {
    type: formats,
    default: '"code-128"',
    description: "The kind of code. code-128 takes any text without accents.",
  },
  height: {
    type: "number",
    default: "64",
    description: "How high the bars are, in px. The higher they are, the easier it is to aim.",
  },
  moduleWidth: {
    type: "number",
    default: "2",
    description:
      "How wide the thinnest bar is, in whole px. The width of the code follows from it and from the value.",
  },
  showValue: {
    type: "boolean",
    default: "true",
    description: "Whether the value stands beside the bars, to be read and typed by hand.",
  },
  valuePosition: {
    type: '"below" | "above"',
    default: '"below"',
    description: "Where the value stands.",
  },
  quietZone: {
    type: "boolean",
    default: "true",
    description:
      "The empty edge at both ends, without which a scanner doesn't find the code. Turn it off only where as much room is free around it.",
  },
  tone: {
    type: '"ink" | "primary"',
    default: '"ink"',
    description: "Black, or the theme's colour, as dark as a scanner needs it.",
  },
  surface: {
    type: '"white" | "none"',
    default: '"white"',
    description:
      "The plate, which is white in dark mode too. none is for a label that is white already.",
  },
  rotate: {
    type: "0 | 90",
    default: "0",
    description: "90 turns it to the right, so that it is read from top to bottom.",
  },
  errorLabel: {
    type: "string",
    description:
      "What stands there when the value can't be a barcode. By default an English sentence that says what is wrong.",
  },
};

const encodedRows: PropDocs<EncodedBarcode> = {
  bars: {
    type: "string",
    description:
      "The code from left to right, one sign for the width of the thinnest bar: 1 is dark, 0 is light.",
  },
  text: {
    type: "string",
    description: "What a scanner reads: the value, with its check digit.",
  },
  quiet: {
    type: "readonly [left: number, right: number]",
    description:
      "The empty edge that a scanner needs on the left and on the right, in widths of the thinnest bar.",
  },
};

export default {
  kind: "component",
  id: "barcode",
  title: "Barcode",
  description: "Draws a barcode for a product, a parcel or a ticket, with its check digit.",
  category: "data-display",
  keywords: ["ean", "upc", "isbn", "code 128", "scan", "sku", "label", "ticket"],
  imports: ["Barcode"],
  usage:
    'export function Product() {\n  return <Barcode value="4006381333931" format="ean-13" label="Product code" />;\n}',
  examples: [
    "barcode-basic",
    "barcode-product",
    "barcode-label",
    "barcode-ticket",
    "barcode-typed",
  ],
  exampleTitles: {
    "barcode-product": "With its check digit",
    "barcode-label": "A label to print",
    "barcode-ticket": "Along the side of a ticket",
    "barcode-typed": "As you type",
  },
  notes: [
    {
      id: "formats",
      title: "Which format",
      text: "For a parcel, a ticket or a number of your own take `code-128`: it holds any text without accents, and is the shortest. A product has the format that its number was given in: `ean-13` in most countries and for books, `upc-a` in the United States and Canada, `ean-8` on small packs, and `itf-14` on the cartons they come in. `code-39` is for scanners that know nothing newer.",
    },
    {
      id: "check-digit",
      title: "The check digit",
      text: "The last digit of a product's number is worked out from the others, so that a scanner notices a mistake. Leave it out, and it is added. With one that doesn't fit, a message stands there in place of the code, since the bars of another product are worse than none. So a number of twelve digits is always an EAN-13 without its last digit when you say `ean-13`: one from America is a `upc-a`. `checkDigit` works it out for a form or a list.",
      code: 'import { checkDigit } from "glowyx-ui";\n\ncheckDigit("400638133393", "ean-13"); // "1"',
    },
    {
      id: "scan",
      title: "So that it can be scanned",
      text: "Blurred bars can't be read, so each is a whole number of pixels wide, and the code never shrinks. In a box that is too narrow it scrolls, and in development the console says so: take a `moduleWidth` of 1 or a shorter value there. Keep the empty edges. On paper 1px is 0.26 mm, the least that the standard allows for a product, and 2px suits products and parcels. On a computer's screen a page that is zoomed out loses some of the bars that are 1px wide, so take 2px for a code that is scanned from there. The light of many scanners is red, and to them red bars are pale: on a red theme take the tone `ink`.",
    },
    {
      id: "own-drawing",
      title: "Drawing it yourself",
      text: "`encodeBarcode` gives the bars of a value as ones and zeros, for a canvas, a PDF or a label printer, or to know how wide a code will be. It throws a RangeError for a value that the format can't hold, and its message says what is wrong.",
      code: 'import { encodeBarcode } from "glowyx-ui";\n\nconst { bars, quiet } = encodeBarcode("PKG-00421987");\n// In px, with a moduleWidth of 2.\nconst width = (quiet[0] + bars.length + quiet[1]) * 2;',
    },
    {
      id: "server",
      title: "On a server",
      text: "A server component can render it, and it sends no script to your visitors.",
    },
  ],
  props: [
    { component: "Barcode", rows: barcodeRows, inherits: renderNote("div") },
    { component: "EncodedBarcode", rows: encodedRows },
  ],
  variants: {
    axes: {
      format: ["code-128", "ean-13", "ean-8", "upc-a", "code-39", "itf-14"],
      value: ["below", "above", "hidden"],
      rotate: ["0", "90"],
      tone: ["ink", "primary"],
    },
    except: [
      {
        when: { value: ["hidden"], rotate: ["90"] },
        why: "Without a value it is the same code, only turned.",
      },
    ],
  },
  accessibility:
    "One picture, named by label and then by the value digit by digit, as a number of thirteen digits would else be read as trillions. The value is real text, and one press selects all of it. A value that can't be a barcode shows its message as text with a warning sign. In forced colours and on paper the code keeps its black on white, as a scanner needs it.",
  motion: "Nothing in it moves.",
  variables: [
    {
      name: "--glowyx-barcode-radius",
      type: "radius",
      default: "calc(var(--radius) * 0.875)",
      description: "The corner of the card, or of the white ground.",
    },
  ],
} as const satisfies Item;
