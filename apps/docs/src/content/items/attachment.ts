import type {
  AttachmentLabels,
  AttachmentListOwnProps,
  AttachmentOwnProps,
  AttachmentRemoveOwnProps,
} from "glowyx-ui";
import type { ReactNode } from "react";
import type { Item } from "../item.ts";
import { partsNote, renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const list: PropDocs<AttachmentListOwnProps> = {
  label: {
    type: "string",
    default: '"Attachments"',
    description: "The name of the list, for screen readers.",
  },
  layout: {
    type: '"wrap" | "scroll"',
    default: '"wrap"',
    description:
      "wrap goes on in the next line. scroll keeps to one row that scrolls sideways, for a prompt.",
  },
  onEmptyFocus: {
    type: "() => void",
    description:
      "Called when the last file was removed with the keyboard, and nothing in the list is left to take the focus. Put it into the text field.",
  },
};

const attachment: PropDocs<AttachmentOwnProps> = {
  name: {
    type: "string",
    default: "that of file",
    description:
      "Its name with its ending. A long one is cut in its middle, so that the ending stays.",
  },
  type: {
    type: "string",
    default: "that of file",
    description: 'Its MIME type, such as "image/png". It counts more than the name\'s ending.',
  },
  bytes: {
    type: "number",
    default: "that of file",
    description: "Its size in bytes. 0 is an empty file: leave it out when it isn't known.",
  },
  file: {
    type: "Blob",
    description:
      "What somebody has just chosen. A picture is shown, as far as the browser can draw it.",
  },
  src: {
    type: "string",
    description: "The address of a small picture of it. It counts more than file.",
  },
  href: {
    type: "string",
    description:
      "Where it opens. An address that isn't safe to follow, blob: among them, opens nothing.",
  },
  nameRender: {
    type: "ReactElement",
    description: "Opens it in place of href: your router's link, or a button for a preview.",
  },
  variant: {
    type: '"tile" | "row" | "chip"',
    default: '"tile"',
    description:
      "A square with the picture or the icon, a row with the name and the size, or one line for a message that was sent.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "Tiles of 48, 64 and 80px, rows of 40, 48 and 56px, chips of 28, 32 and 40px.",
  },
  status: {
    type: '"uploading" | "processing" | "ready" | "error"',
    default: '"ready"',
    description: "processing is a file that has arrived and is still being read.",
  },
  progress: {
    type: "number | null",
    default: "null",
    description:
      "How much of it has arrived, from 0 to 100. Leave it out, or pass null, when nobody knows.",
  },
  error: { type: "string", description: 'Why it failed, with status="error".' },
  onRetry: {
    type: "() => unknown",
    description:
      'Adds a button to try again, with status="error". It works for as long as a returned promise does.',
  },
  onRemove: {
    type: "() => unknown",
    description: "Adds a button to remove it. Taking it out of the list is up to you.",
  },
  locale: {
    type: "Intl.LocalesArgument",
    description: "How the size and the progress are written. Default: the reader's own language.",
  },
  labels: {
    type: "Partial<AttachmentLabels>",
    description: "The words, for a page in another language. See the table below.",
  },
};

const labels: PropDocs<AttachmentLabels> = {
  kind: {
    type: "(kind: FileKind) => string",
    default: '"PDF", "Spreadsheet", …',
    description: "The file's kind, read after its name, and shown when its size isn't known.",
  },
  uploading: {
    type: "(percent: string | null) => string",
    default: '"Uploading, 42%"',
    description: "Stands in place of the size while it is uploaded.",
  },
  processing: {
    type: "string",
    default: '"Reading"',
    description: "Stands in place of the size while your server reads it.",
  },
  progress: {
    type: '(name: string, status: "uploading" | "processing") => string',
    default: '"Uploading Lease.pdf"',
    description: "The name of the ring that shows how far it is.",
  },
  ready: {
    type: "(name: string) => string",
    default: '"Lease.pdf is ready"',
    description: "Said when it is there.",
  },
  failed: {
    type: "string",
    default: '"Upload failed"',
    description: "Stands there when no error says why.",
  },
  failure: {
    type: "(name: string, error: string) => string",
    default: '"Lease.pdf: Upload failed"',
    description: "Said when it failed.",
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

const remove: PropDocs<AttachmentRemoveOwnProps> = {
  onRemove: {
    type: "() => unknown",
    default: "that of the Attachment",
    description: "Takes the file out of your list.",
  },
  label: {
    type: "string",
    default: '"Remove Lease.pdf"',
    description: "The name of the button.",
  },
};

const media: PropDocs<{ children: ReactNode }> = {
  children: {
    type: "ReactNode",
    default: "the picture, or the icon of its kind",
    description: "What stands in their place, such as an icon of your own.",
  },
};

const info: PropDocs<{ children: ReactNode }> = {
  children: {
    type: "ReactNode",
    default: "the size, or how far it is",
    description:
      "What stands in place of the size once the file is ready, such as 12 pages. A tile shows its name alone.",
  },
};

export default {
  kind: "component",
  id: "attachment",
  title: "Attachment",
  description: "A file in a prompt or a message, with its picture, its upload and a way out.",
  category: "ai",
  keywords: ["file chip", "upload progress", "image preview", "chat file", "thumbnail"],
  imports: ["Attachment", "AttachmentList"],
  usage:
    'export function Files() {\n  return (\n    <AttachmentList>\n      <Attachment name="Terrace.jpg" src="/small/terrace.jpg" href="/files/terrace.jpg" />\n      <Attachment name="Floor plan.pdf" bytes={840000} href="/files/floor-plan.pdf" />\n    </AttachmentList>\n  );\n}',
  examples: [
    "attachment-basic",
    "attachment-in-a-message",
    "attachment-in-a-prompt",
    "attachment-states",
    "attachment-many",
    "attachment-own-parts",
  ],
  exampleTitles: {
    "attachment-basic": "One file that opens",
    "attachment-in-a-message": "Files that were sent, and open",
    "attachment-in-a-prompt": "Above the text, while they are uploaded",
    "attachment-states": "On its way, being read, ready, failed",
    "attachment-many": "Twelve files in one row",
    "attachment-own-parts": "Your own words and icon",
  },
  panel: { controls: { Attachment: { progress: { range: [0, 100, 5] } } } },
  notes: [
    {
      id: "files",
      title: "Files that somebody chose",
      text: "Pass a File as `file`, and its name, kind and size are read from it. A picture is shown from the computer at once, before it is uploaded, and its address is given back when the file goes. What the browser can't draw, such as a HEIC in most of them or a broken file, has the icon of its kind.",
    },
    {
      id: "strangers",
      title: "Files from strangers",
      text: "A picture is only ever drawn as a picture, so nothing in an SVG runs. An `href` that begins with `javascript:`, `data:` or `blob:` opens nothing, because a page behind it would run as one of yours. To show such a file, pass a button as `nameRender` and open a preview.",
    },
    {
      id: "failed",
      title: "A file that failed stays",
      text: "It says why, and offers another try when there is an `onRetry`. A tile grows for it, so that the reason can be read without a mouse. The ring never runs backwards, unless the upload begins again after an error.",
    },
  ],
  size: {
    limit: 4500,
    why: "It has four states in three forms, a list that scrolls, and the words of each for a screen reader.",
  },
  props: [
    { component: "AttachmentList", rows: list, inherits: partsNote },
    { component: "Attachment", rows: attachment },
    { component: "Attachment labels", rows: labels },
    { component: "AttachmentMedia", rows: media, inherits: renderNote("span") },
    { component: "AttachmentInfo", rows: info, inherits: renderNote("span") },
    { component: "AttachmentRemove", rows: remove },
  ],
  variants: {
    axes: {
      variant: ["tile", "row", "chip"],
      status: ["ready", "uploading", "processing", "error"],
      size: ["sm", "md", "lg"],
      media: ["file", "picture"],
    },
  },
  keyboard: [
    { keys: "Tab", action: "Goes to each file that opens, and to its buttons." },
    { keys: "Enter", action: "Opens the file, or presses the button." },
  ],
  accessibility:
    'A list, in which each file is read with its name, its kind and its size in full words: "Lease.pdf, PDF, 248 kilobytes". A picture has the name as its alternative text. The ring is a progress bar named after the file. When a file is there or has failed while it was watched, that is said once. Remove is always there for a finger, and shows under a mouse and with the focus. After a removal with the keyboard the focus goes to the next file, else to the one before, else to where `onEmptyFocus` puts it. A mouse leaves it where it was, such as in the text field.',
  motion:
    "The ring grows in 150 milliseconds, and turns while nobody knows how far it is. Remove fades in within 150 milliseconds. A row that scrolls glides to a file that was added. With reduced motion all of it is there at once, and the ring stands still in dashes.",
  variables: [
    {
      name: "--glowyx-attachment-radius",
      type: "radius",
      default: "var(--radius)",
      description: "The corner.",
    },
    {
      name: "--glowyx-attachment-tile-size",
      default: "4rem",
      description: "How large a `tile` is.",
    },
  ],
} as const satisfies Item;
