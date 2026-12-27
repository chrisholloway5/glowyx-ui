import type { FileItemLabels, FileItemOwnProps, FileThumbOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const props: PropDocs<FileItemOwnProps> = {
  name: {
    type: "string",
    description:
      "The file's name with its ending. A long one is cut in its middle, so that the ending stays. Required.",
  },
  bytes: {
    type: "number",
    description: "Its size in bytes. Leave it out when it isn't known: 0 is an empty file.",
  },
  type: {
    type: "string",
    description:
      "Its MIME type, such as a File's type. Without it the name's ending tells the kind.",
  },
  detail: {
    type: "ReactNode",
    description:
      'What else there is to say, after the size: "Changed yesterday". A chip has no room for it.',
  },
  src: {
    type: "string",
    description:
      "The address of a small picture of it. Without one, or when it can't be loaded, it has the icon of its kind. A small chip always has the icon.",
  },
  href: { type: "string", description: "Where the file is. The whole of the item opens it." },
  nameRender: {
    type: "ReactElement",
    description: "Opens the file in place of href: your router's link, or a button for a preview.",
  },
  layout: {
    type: '"row" | "tile" | "chip"',
    default: '"row"',
    description: "A row, a tile with the picture above the name, or a chip of one line.",
  },
  variant: {
    type: '"outline" | "plain"',
    default: '"outline"',
    description: "With a line round it, or without, for a list that has lines of its own.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "Rows of 40, 48 and 56px, tiles of 128, 160 and 192px, chips of 28, 32 and 40px.",
  },
  state: {
    type: '"ready" | "uploading" | "done" | "error" | "missing"',
    default: '"ready"',
    description:
      "done is a file that has just arrived, missing one that is no longer there: it can't be opened.",
  },
  progress: {
    type: "number | null",
    default: "null",
    description:
      "How much of it has arrived, from 0 to 100. Without it the bar only says that something happens.",
  },
  error: {
    type: "string",
    description:
      'Why it failed, with state="error". A chip only reads it aloud: write it beside the chip too.',
  },
  actions: {
    type: "ReactNode",
    description: "Buttons of your own, before those to try again and to remove.",
  },
  onRemove: {
    type: "() => void",
    description: "Adds a button to remove it. Taking it out of the list is up to you.",
  },
  onRetry: {
    type: "() => void",
    description: 'Adds a button to try again, with state="error".',
  },
  selected: { type: "boolean", default: "false", description: "Marks it as chosen." },
  disabled: {
    type: "boolean",
    default: "false",
    description: "It can't be opened, tried again or removed now.",
  },
  locale: {
    type: "Intl.LocalesArgument",
    description: "How the size and the progress are written. Default: the reader's own language.",
  },
  labels: {
    type: "Partial<FileItemLabels>",
    description: "The words, for a page in another language. See the table below.",
  },
};

const labels: PropDocs<FileItemLabels> = {
  kind: {
    type: "(kind: FileKind) => string",
    default: '"PDF", "Spreadsheet", …',
    description: "The file's kind, read after its name and shown when nothing else is known of it.",
  },
  uploading: {
    type: "(percent: string | null) => string",
    default: '"Uploading, 42%"',
    description: "Stands in place of the size while the file is on its way.",
  },
  progress: {
    type: "(name: string) => string",
    default: '"Uploading Lease.pdf"',
    description: "The name of the progress bar.",
  },
  uploaded: {
    type: "string",
    default: '"Uploaded"',
    description: "Read before the size with done, and said when a file has arrived.",
  },
  failed: {
    type: "string",
    default: '"Upload failed"',
    description: "Stands there when there is no error to show.",
  },
  missing: {
    type: "string",
    default: '"No longer available"',
    description: "Stands there when the file is missing.",
  },
  selected: {
    type: "string",
    default: '"Selected"',
    description: "Read after the name of a chosen file.",
  },
  retry: {
    type: "(name: string) => string",
    default: '"Try Lease.pdf again"',
    description: "The name of the button to try again.",
  },
  remove: {
    type: "(name: string) => string",
    default: '"Remove Lease.pdf"',
    description: "The name of the button to remove it.",
  },
};

const thumbProps: PropDocs<FileThumbOwnProps> = {
  name: { type: "string", description: "The file's name, whose ending tells the kind." },
  type: {
    type: "string",
    description: "The file's MIME type. It counts more than the ending.",
  },
  src: {
    type: "string",
    description:
      "The address of a picture of the file. Without one, or when it can't be loaded, it is the icon.",
  },
  size: {
    type: '"sm" | "md" | "lg" | "full"',
    default: '"md"',
    description: "28, 32 or 40px, or as wide as its place, 4 to 3.",
  },
  label: {
    type: "string",
    description:
      "What it shows, for one without the file's name beside it. Without it, it is hidden from screen readers.",
  },
};

export default {
  kind: "component",
  id: "file-item",
  title: "File Item",
  description: "A file with its kind, name, size and state, as a row, a tile or a chip.",
  category: "data-display",
  keywords: ["attachment", "upload progress", "file list", "document", "file card", "download"],
  imports: ["FileItem"],
  usage:
    'export function Lease() {\n  return <FileItem name="Lease 2026.pdf" bytes={248000} href="/files/lease-2026.pdf" />;\n}',
  examples: ["file-item-list", "file-item-tiles", "file-item-upload", "file-item-chips"],
  exampleTitles: {
    "file-item-upload": "While files are uploaded",
    "file-item-chips": "Attachments",
  },
  notes: [
    {
      id: "lists",
      title: "In a list",
      text: "Pass `render={<li />}` inside a `ul`, so that a screen reader says how many files there are. When a file is removed by its button, the focus goes to the button of the next one in that list.",
    },
    {
      id: "opening",
      title: "A preview or your router",
      text: "`nameRender` is what the name is drawn as, and all of the item presses it. Other buttons in the item keep their own presses.",
      code: '<FileItem\n  name="Lease 2026.pdf"\n  nameRender={<button type="button" onClick={() => setPreview("lease")} />}\n/>',
    },
    {
      id: "height",
      title: "What stands in the second line",
      text: "The progress, the error and the size stand in the same place, so a row keeps its height while its state changes. A text that is too long for the line isn't cut: the row grows.",
    },
  ],
  size: {
    limit: 3500,
    why: "It has five states in three layouts, and the words of each for a screen reader.",
  },
  props: [
    { component: "FileItem", rows: props, inherits: renderNote("div") },
    { component: "FileItem labels", rows: labels },
    { component: "FileThumb", rows: thumbProps, inherits: renderNote("span") },
  ],
  variants: {
    axes: {
      layout: ["row", "tile", "chip"],
      size: ["sm", "md", "lg"],
      state: ["ready", "uploading", "done", "error", "missing"],
      media: ["icon", "picture"],
      variant: ["outline", "plain"],
    },
    except: [
      {
        when: { state: ["missing"], media: ["picture"] },
        why: "The picture of a file that is gone isn't asked for.",
      },
      {
        when: { layout: ["chip"], size: ["sm"], media: ["picture"] },
        why: "At 20px nobody can tell what a picture shows.",
      },
      {
        when: { layout: ["tile", "chip"], variant: ["plain"] },
        why: "The plain one is meant for rows in a list with lines of its own.",
      },
    ],
  },
  keyboard: [
    { keys: "Tab", action: "Goes to the name, when the file can be opened, and to each button." },
    { keys: "Enter", action: "Opens the file, or presses the button." },
  ],
  accessibility:
    'After the name a screen reader hears the kind and the size in full words: "Lease 2026.pdf, PDF, 248 kilobytes". The name is read whole, however short it is drawn, and a tooltip shows it. The buttons are named after the file. The progress is a progress bar. When a file has arrived or failed while it was watched, that is said once. After Try again the focus stays on the file, and not on Remove, which a second press would hit.',
  motion:
    "The bar grows in 150 milliseconds. Without a number it runs along the edge, and with reduced motion it stands there in stripes.",
  variables: [
    {
      name: "--glowyx-file-item-radius",
      type: "radius",
      default: "var(--radius)",
      description: "The corner.",
    },
    {
      name: "--glowyx-file-item-height",
      default: "3rem",
      description: "The least height of a row.",
    },
    {
      name: "--glowyx-file-item-tile-width",
      default: "10rem",
      description: "How wide a `tile` is.",
    },
  ],
} as const satisfies Item;
