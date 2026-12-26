import type { FilePreviewAddress, FilePreviewLabels, FilePreviewOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const props: PropDocs<FilePreviewOwnProps> = {
  file: {
    type: "File | FilePreviewAddress",
    description:
      "A File from an input or a drop, or the name and the address of one on your server. Required.",
  },
  height: {
    type: "number | string",
    default: '"24rem"',
    description:
      "How high a picture, a PDF and a text are: pixels or a CSS size. A film is no higher, and a sound and a file without a preview are as high as they need.",
  },
  head: {
    type: '"shown" | "none"',
    default: '"shown"',
    description: "The bar with the name, the kind, the size and the download.",
  },
  actions: {
    type: "ReactNode",
    description: "Your own buttons in the bar, before the download.",
  },
  download: {
    type: "boolean",
    default: "true",
    description: "Whether the file can be saved from here.",
  },
  textLimit: {
    type: "number",
    default: "100_000",
    description: "How many bytes of a text are read and shown at most. A sentence says so.",
  },
  renderers: {
    type: "Partial<Record<FileKind, (file: FilePreviewRendererFile) => ReactNode>>",
    description:
      "Your own previews, by the kind of file: for one that has none, such as sheet, or in place of ours. Each gets { name, type, size, kind, url }.",
  },
  fallback: {
    type: "ReactNode",
    description:
      "What stands there when there is nothing to show. Default the file's icon, a sentence and a download.",
  },
  locale: {
    type: "Intl.LocalesArgument",
    description: "Whose numbers the size is written in. Default: the reader's own language.",
  },
  labels: {
    type: "Partial<FilePreviewLabels>",
    description: "The words, for a page in another language. See the table below.",
  },
};

const address: PropDocs<FilePreviewAddress> = {
  name: {
    type: "string",
    description:
      "Its name with the ending, which tells the kind when there is no type. Required. A long one is cut in its middle.",
  },
  url: {
    type: "string | null",
    description:
      "Where it is. Without one the address is still on its way, and the preview keeps its place for it.",
  },
  type: {
    type: "string",
    description: "Its MIME type. It counts more than the name's ending.",
  },
  size: {
    type: "number",
    description: "Its size in bytes. Leave it out when it isn't known: 0 is an empty file.",
  },
};

const labels: PropDocs<FilePreviewLabels> = {
  kind: {
    type: "(kind: FileKind) => string",
    default: '"PDF", "Picture", …',
    description: "The file's kind, before its size.",
  },
  download: {
    type: "(name: string) => string",
    default: '"Download report.pdf"',
    description: "The names of the download buttons.",
  },
  downloadShort: {
    type: "string",
    default: '"Download"',
    description: "What is written on the large one. Its name should begin with it.",
  },
  loading: {
    type: "string",
    default: '"Loading the preview"',
    description: "Said while a file is on its way.",
  },
  cut: {
    type: "(shown: string) => string",
    default: '"Only the first 100 kB are shown."',
    description: "Below a text of which only the start is shown.",
  },
  empty: {
    type: "string",
    default: '"This file is empty."',
    description: "For a file of 0 bytes.",
  },
  unknown: {
    type: "string",
    default: '"There is no preview for this kind of file."',
    description: "For a kind that a browser can't show.",
  },
  failed: {
    type: "string",
    default: '"This file can\'t be shown here."',
    description: "For a file that couldn't be loaded or read.",
  },
};

export default {
  kind: "component",
  id: "file-preview",
  title: "File Preview",
  description: "Shows what is in a file: a picture, video, sound, PDF or text, or how to get it.",
  category: "media",
  keywords: [
    "file viewer",
    "document preview",
    "pdf viewer",
    "attachment",
    "quick look",
    "image preview",
    "text viewer",
  ],
  imports: ["FilePreview"],
  usage:
    '<FilePreview file={{ name: "Lease 2026.pdf", url: "/files/lease-2026.pdf", size: 248_000 }} />',
  examples: [
    "file-preview-picture",
    "file-preview-choose",
    "file-preview-in-a-dialog",
    "file-preview-own-renderer",
  ],
  exampleTitles: {
    "file-preview-choose": "A file before it is uploaded",
    "file-preview-in-a-dialog": "Opened from a list",
    "file-preview-own-renderer": "A CSV as a table",
  },
  notes: [
    {
      id: "safe",
      title: "Files from strangers",
      text: "Nothing in a file is run. HTML is shown as text, and an SVG as a picture, in which scripts don't work. A File that only calls itself a PDF is handed to the browser as a PDF or not at all, and a File is saved by a button and never opened as a page. A PDF at an address of your own site is fetched first and handed over in the same way, so that a page which calls itself report.pdf doesn't run as one of yours. One of another site is shown as that site sends it, and can't reach your page. Anybody can still open the address itself in a tab: so let your server send strangers' files with `Content-Disposition: attachment` and `X-Content-Type-Options: nosniff`, or from a site of their own.",
    },
    {
      id: "pdf",
      title: "PDF",
      text: "The browser's own viewer shows it. Chrome on Android and the browsers inside some apps have none, and there the download stands in its place, as it does when your `Content-Security-Policy` forbids `object-src`. One of your own site is fetched whole before it is shown: a policy has to allow `blob:` in `object-src`, and your site in `connect-src`. For the same pages everywhere give a renderer for `pdf`.",
    },
    {
      id: "text",
      title: "Texts, code and data",
      text: "Text is read as UTF-8, and of a long one only the start is fetched. From another site this needs that site's leave, by its CORS headers; pictures, sounds and films don't. CSV and TSV are shown as text, until you give a renderer for `sheet`.",
    },
    {
      id: "own-renderers",
      title: "Your own preview for a kind",
      text: "A renderer gets the file with an address to read it from, also for a File, whose address goes with the preview. Never put the address of a stranger's file into an `iframe`: a page in it would run as one of yours.",
      code: "<FilePreview\n  file={file}\n  renderers={{ model: ({ url, name }) => <ModelViewer src={url} title={name} /> }}\n/>",
    },
    {
      id: "address-later",
      title: "An address that comes later",
      text: "Many servers give out an address for each file on request. Pass the name at once and the `url` when you have it: the head is there from the start, and nothing moves when the file comes.",
    },
  ],
  props: [
    { component: "FilePreview", rows: props, inherits: renderNote("div") },
    { component: "FilePreviewAddress", rows: address },
    { component: "FilePreview labels", rows: labels },
  ],
  variants: {
    axes: {
      kind: ["image", "video", "audio", "pdf", "text", "other"],
      head: ["shown", "none"],
      state: ["ready", "loading", "error"],
    },
    except: [
      {
        when: { kind: ["video", "audio", "pdf", "text", "other"], state: ["loading", "error"] },
        why: "Every kind waits and fails alike, so each state is drawn once.",
      },
    ],
  },
  keyboard: [
    {
      keys: "Tab",
      action: "Goes to the buttons, to the player, and to a text that is longer than its box.",
    },
    { keys: "Arrow keys", action: "Scroll the text." },
  ],
  accessibility:
    "The preview is a group named by the file. Its head says the name, whole however short it is drawn, then the kind and the size in full words, then “Download report.pdf”. A picture has the file's name for its text, since nobody knows what it shows: where you do, say it beside it. While a file loads, when it can't be shown and when only the start of a text is there, that is said once.",
  size: {
    limit: 3600,
    why: "One frame for seven kinds of files: it reads a text only as far as it is shown, keeps a false PDF from running as a page, and has words for each way in which a file can't be shown.",
  },
  motion:
    "A small ring turns when a file takes longer than 200 milliseconds. With reduced motion it stands still.",
  variables: [
    {
      name: "--glowyx-file-preview-radius",
      type: "radius",
      default: "calc(var(--radius) * 1.25)",
      description: "The corner.",
    },
  ],
} as const satisfies Item;
