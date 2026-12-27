import type { DownloadQrCodeOptions, QrCodeOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const codeRows: PropDocs<QrCodeOwnProps> = {
  value: { type: "string", description: "What a phone reads: an address, or any other text." },
  label: {
    type: "string",
    description:
      'What the code is for, for people who can\'t see it, such as "Link to the menu". Required.',
  },
  size: {
    type: 'number | "100%"',
    default: "160",
    description:
      'The width of the plate, in px, which grow with the text, or "100%" for all there is.',
  },
  level: {
    type: '"L" | "M" | "Q" | "H"',
    default: '"M"',
    description:
      "How much of the code may be dirty or covered and still be read: about 7, 15, 25 or 30%. A higher one has more squares.",
  },
  quietZone: {
    type: "number",
    default: "4",
    description: "The empty edge that readers need, in squares. The standard asks for 4.",
  },
  shape: {
    type: '"square" | "rounded" | "dots"',
    default: '"square"',
    description: "rounded joins squares that touch into soft lines.",
  },
  eyes: {
    type: '"square" | "rounded"',
    default: '"square"',
    description: "The three large marks in the corners.",
  },
  logo: {
    type: "ReactNode",
    description:
      "A mark in the middle, such as an svg or an img. The code then has the level H, and no squares behind the mark.",
  },
  logoSize: {
    type: "number",
    default: "0.2",
    description:
      "The mark's share of the code's width. It becomes less where the code couldn't be read any more, and is never above 0.3.",
  },
  tone: {
    type: '"ink" | "primary"',
    default: '"ink"',
    description: "Black, or the theme's colour, as dark as a reader needs it.",
  },
  surface: {
    type: '"white" | "card"',
    default: '"white"',
    description:
      "The plate: white, or the theme's light card colour. It is light in dark mode too.",
  },
  state: {
    type: '"ready" | "loading" | "expired"',
    default: '"ready"',
    description:
      "loading while the value is on its way, expired when it doesn't work any more. Neither draws the value.",
  },
  onRefresh: {
    type: "() => unknown",
    description:
      "Shows a button over an expired code. While a promise that it returns is pending, the button is busy.",
  },
  showValue: {
    type: "boolean",
    default: "false",
    description: "Shows the value below a code that is ready, to be typed by hand or copied.",
  },
  loadingLabel: {
    type: "string",
    default: '"Loading"',
    description: "What a screen reader says while it loads.",
  },
  expiredLabel: {
    type: "string",
    default: '"Code expired"',
    description: "What stands over an expired code.",
  },
  refreshLabel: {
    type: "string",
    default: '"New code"',
    description: "The button over an expired code.",
  },
  errorLabel: {
    type: "string",
    description:
      "What stands there when the value is empty or too long. By default an English sentence that names the limit.",
  },
};

const downloadRows: PropDocs<DownloadQrCodeOptions> = {
  type: {
    type: '"png" | "svg"',
    default: '"png"',
    description: "A PNG opens everywhere, an SVG can be printed at any size.",
  },
  name: {
    type: "string",
    default: '"qr-code"',
    description: "The file's name, without its ending.",
  },
  size: {
    type: "number",
    default: "1024",
    description: "The width of the picture with its empty edge, in px.",
  },
  color: {
    type: "string",
    default: '"#000"',
    description: "A dark colour for the squares, in any form that CSS knows. The ground is white.",
  },
  level: codeRows.level,
  quietZone: codeRows.quietZone,
  shape: codeRows.shape,
  eyes: codeRows.eyes,
};

export default {
  kind: "component",
  id: "qr-code",
  title: "QR Code",
  description: "A crisp QR code for a link, a ticket or a login, with room for a logo.",
  category: "data-display",
  keywords: ["qr", "barcode", "scan", "ticket", "two-factor", "share link", "download", "2fa"],
  imports: ["QrCode"],
  usage:
    'export function Menu() {\n  return <QrCode value="https://example.com/menu" label="Link to the menu" />;\n}',
  examples: [
    "qr-code-basic",
    "qr-code-with-a-logo",
    "qr-code-login",
    "qr-code-download",
    "qr-code-to-type",
  ],
  exampleTitles: {
    "qr-code-login": "A login that expires",
    "qr-code-to-type": "With the text below",
  },
  notes: [
    {
      id: "beside",
      title: "Put the link beside it",
      text: "Whoever reads the page on a phone can't scan it, and neither can somebody who doesn't see it. So put the same link beside the code, or set `showValue` when the text is short enough to type.",
    },
    {
      id: "readable",
      title: "So that it can be read",
      text: "Short values make large squares: a link of 25 letters has 25 squares side by side at the level M, and one of 200 letters has 57. Below 2px for each square many cameras fail, and in development the console says so. Leave the empty edge as it is, since a missing one is the commonest reason why a code can't be read. On paper, make it at least 2 cm wide and try it with an old phone.",
    },
    {
      id: "logo",
      title: "With a logo",
      text: "The squares behind the logo are left out, and what the code loses is made good by the level H. The logo gets no more room than that allows: in a short code it can be smaller than you ask for. An `<img>` or an `<svg>` fills its place. It is black by default, as the plate is always light.",
    },
    {
      id: "expired",
      title: "Codes that expire",
      text: "Your app knows when a code is too old, so it sets `state`. An expired code is blurred, and what lies under the blur is another text: nobody can get the old value out of the picture. Return a promise from `onRefresh`, then set the new `value` and `state` when you have them.",
    },
    {
      id: "download",
      title: "Saving it",
      text: "`downloadQrCode` makes the file in the browser. It takes the same looks as the component, but no logo, which can be anything that React draws. It rejects when the value is empty or too long.",
      code: 'await downloadQrCode("https://example.com/menu", { type: "svg", name: "menu" });',
    },
    {
      id: "server",
      title: "On a server",
      text: "A server component can render it, and a code without `onRefresh` sends no script to the browser.",
    },
  ],
  props: [
    { component: "QrCode", rows: codeRows, inherits: renderNote("div") },
    { component: "downloadQrCode", rows: downloadRows },
  ],
  variants: {
    axes: {
      shape: ["square", "rounded", "dots"],
      eyes: ["square", "rounded"],
      level: ["L", "M", "Q", "H"],
      tone: ["ink", "primary"],
      state: ["ready", "loading", "expired"],
    },
    except: [
      {
        when: { state: ["loading", "expired"], level: ["L", "Q", "H"] },
        why: "Without a code to read, its level can't be seen.",
      },
      {
        when: { state: ["loading", "expired"], tone: ["primary"] },
        why: "It is so pale then that its colour hardly shows.",
      },
      {
        when: { state: ["loading"], shape: ["rounded", "dots"] },
        why: "While it loads only the corner marks are there.",
      },
    ],
  },
  accessibility:
    "One picture with the name you give it in label. A logo is decoration and isn't read. While the code loads, a status says so. With onRefresh, a screen reader hears when the code expires, and after a press on the button the focus goes to the new code. In forced colours the code keeps its black on white, as a reader needs it.",
  motion: "Nothing moves but the spinner while it loads, which stands still with reduced motion.",
  size: {
    limit: 3500,
    why: "The page and the saved file share one drawing: outlines without seams in three shapes, the corner marks, and the room that a logo may take.",
  },
  variables: [
    {
      name: "--glowyx-qr-code-radius",
      type: "radius",
      default: "calc(var(--radius) * 1.25)",
      description: "The corner of the ground.",
      part: "qr-code-plate",
    },
  ],
} as const satisfies Item;
