import type { DocumentViewerOwnProps, DocumentViewerToolbarOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const viewer: PropDocs<DocumentViewerOwnProps> = {
  source: {
    type: "DocumentSource",
    description:
      "The document: from createPdfSource, or anything of yours that can draw a page. Make it once, outside of the component or in useMemo, as another source is another document.",
  },
  pages: {
    type: "readonly { src, width, height, alt?, text? }[]",
    description:
      "Pictures of the pages, in place of a source. text is what the page says: a string for screen readers, or a list of words with their places, which can then be selected too.",
  },
  page: {
    type: "number",
    description:
      "The page one is on, counted from 1. Use with onPageChange to control it. A number beyond the last page is the last one.",
  },
  defaultPage: { type: "number", default: "1", description: "The page it opens at." },
  onPageChange: {
    type: "(page: number) => void",
    description:
      "Called when another page fills most of the view. Another source begins at page 1, unless you pass another page with it.",
  },
  zoom: {
    type: '"width" | "page" | number',
    description:
      "width fits the widest page, page shows the largest one whole, and 1 is 100%. Use with onZoomChange to control it.",
  },
  defaultZoom: {
    type: '"width" | "page" | number',
    default: '"width"',
    description: "The first zoom, when you do not control it.",
  },
  onZoomChange: {
    type: "(zoom) => void",
    description: "Called with a number from 0.25 to 5, or with width or page.",
  },
  layout: {
    type: '"scroll" | "single" | "facing"',
    default: '"scroll"',
    description:
      "scroll: all pages below each other. single: one at a time. facing: two side by side as in a book, whose cover stands alone.",
  },
  rotation: {
    type: "0 | 90 | 180 | 270",
    description: "How far all pages are turned, clockwise.",
  },
  defaultRotation: {
    type: "0 | 90 | 180 | 270",
    default: "0",
    description: "How far they are turned at first.",
  },
  onRotationChange: {
    type: "(rotation) => void",
    description: "Called when the pages are turned.",
  },
  tools: {
    type: '("page" | "zoom" | "rotate" | "download" | "print" | "fullscreen")[]',
    default: "all",
    description:
      "What the toolbar offers. Download and print need a href, and full screen a browser that has it.",
  },
  href: {
    type: "string",
    description:
      "The address of the file itself: to download, to print, and to open when it can't be shown here.",
  },
  fileName: {
    type: "string",
    default: "the end of its address",
    description: "What a download is called.",
  },
  label: {
    type: "string",
    default: "the file's own title",
    description: "The name of the viewer for screen readers.",
  },
  renderOverlay: {
    type: "(page: { page, width, height }) => ReactNode",
    description:
      "Something to lay over a page, such as marks or form fields. Place it in percent or in the page's own pixels. Only pages near the view are drawn, so keep its state outside.",
  },
  dimPages: {
    type: "boolean",
    default: "false",
    description: "Takes a little light off the paper in dark mode.",
  },
  labels: {
    type: "Partial<DocumentViewerLabels>",
    description:
      "Every word of it, for another language: document, pages, page, toolbar, pageNumber, pageCount, previousPage, nextPage, zoomIn, zoomOut, zoom, zoomWidth, zoomPage, rotate, download, print, enterFullscreen, exitFullscreen, more, loading, open, retry, empty, broken, notFound, crossOrigin, password, passwordField, passwordOpen, passwordWrong, noText and pageError. page, pageCount and zoom are functions.",
  },
};

const toolbar: PropDocs<DocumentViewerToolbarOwnProps> = {
  children: {
    type: "ReactNode",
    description: "Buttons of your own, before those that turn, save and print.",
  },
};

export default {
  kind: "component",
  id: "document-viewer",
  title: "Document Viewer",
  description: "Pages of a document to read, enlarge, turn and leaf through.",
  category: "media",
  keywords: ["pdf", "pdf viewer", "pdf.js", "document preview", "file preview", "scan", "pages"],
  imports: ["DocumentViewer"],
  usage: `const pages = [
  { src: "/report/1.webp", width: 1240, height: 1754, text: "Report of the year" },
  { src: "/report/2.webp", width: 1240, height: 1754, text: "Visitors, month by month" },
];

export function Report() {
  return <DocumentViewer pages={pages} href="/report.pdf" label="Report of the year" />;
}`,
  examples: [
    "document-viewer-pages",
    "document-viewer-overlay",
    "document-viewer-in-a-dialog",
    "document-viewer-protected",
  ],
  exampleTitles: {
    "document-viewer-pages": "A report from pictures of its pages",
    "document-viewer-overlay": "Marks on a plan",
    "document-viewer-in-a-dialog": "Read before you sign",
    "document-viewer-protected": "A file with a password",
  },
  props: [
    { component: "DocumentViewer", rows: viewer, inherits: renderNote("div") },
    { component: "DocumentViewerToolbar", rows: toolbar, inherits: renderNote("div") },
  ],
  variants: {
    axes: {
      layout: ["scroll", "single", "facing"],
      zoom: ["width", "page", "number"],
      state: ["ready", "loading", "error", "password"],
    },
    except: [
      {
        when: { state: ["loading", "error", "password"], zoom: ["page", "number"] },
        why: "Without a document there is nothing to enlarge.",
      },
      {
        when: { state: ["loading", "error", "password"], layout: ["single", "facing"] },
        why: "Without a document there are no pages to lay out.",
      },
    ],
  },
  notes: [
    {
      id: "pdf",
      title: "PDF files",
      text: "A PDF is drawn by pdf.js, which you install yourself (`npm install pdfjs-dist`), so apps that only show scans don't carry it. Set its worker once, as here, and pass it to `createPdfSource` with a `url` or with the file as `data`. pdf.js needs a browser: in Next.js load the component that imports it with `dynamic` and `ssr: false`.",
      code: 'import { createPdfSource, DocumentViewer } from "glowyx-ui";\nimport * as pdfjs from "pdfjs-dist";\n\npdfjs.GlobalWorkerOptions.workerSrc = new URL(\n  "pdfjs-dist/build/pdf.worker.min.mjs",\n  import.meta.url,\n).toString();\n\nconst rules = createPdfSource(pdfjs, { url: "/house-rules.pdf" });\n\nexport function HouseRules() {\n  return <DocumentViewer source={rules} href="/house-rules.pdf" />;\n}',
    },
    {
      id: "own-source",
      title: "A source of your own",
      text: "Anything with `load`, `draw` and `destroy` is a source: `load` gives the size of every page, `draw` paints one on a canvas. With `text` the words can be selected and read aloud. Reject `load` with a `DocumentSourceError`, whose reason chooses the sentence that people see: `password`, `broken`, `not-found` or `cross-origin`.",
    },
    {
      id: "height",
      title: "Its height",
      text: "The viewer is 70% of the window high. A class such as `h-96`, or `h-full` in a box that has a height, changes that.",
    },
    {
      id: "printing",
      title: "Printing",
      text: "Print opens the file in a new tab, where the browser prints it. Printing what is drawn on the screen would give blurred pages. Without a `href` there is no print and no download.",
    },
    {
      id: "own-controls",
      title: "Panels and buttons of your own",
      text: "With children you place `DocumentViewerToolbar` and `DocumentViewerPages` yourself. `useDocumentViewer` works in every component inside: it has the page, the zoom and the rotation with the functions that change them, the table of contents as `outline`, and `setHighlights` to mark passages. A panel beside the pages takes the class `row-start-2`, with `col-start-1` or `col-start-3`.",
      code: 'function Contents() {\n  const { outline, goToPage } = useDocumentViewer();\n  return (\n    <ul className="col-start-1 row-start-2 w-48 overflow-y-auto border-e">\n      {outline.map(({ title, page }) => (\n        <li key={title}>\n          <button type="button" onClick={() => page && goToPage(page)}>{title}</button>\n        </li>\n      ))}\n    </ul>\n  );\n}',
    },
  ],
  keyboard: [
    {
      keys: "Page Up or Page Down",
      action: "Scroll by a view. One page at a time, turn over at its end.",
    },
    { keys: "Home or End", action: "Go to the first page or the last." },
    { keys: "+ or -", action: "Enlarge the pages, or make them smaller." },
    {
      keys: "Left or Right Arrow",
      action: "One page at a time, turn over while the page fits the width.",
    },
    {
      keys: "Enter",
      action:
        "In the field for the page, go there. A number beyond the last page goes to the last.",
    },
    {
      keys: "Ctrl or Command + wheel",
      action: "Zooms towards the pointer, as a pinch on a trackpad does.",
    },
  ],
  accessibility:
    "The viewer is a region, and each page a group called “Page 3 of 12”. The words of a page lie over it in the file's own order, unseen, to be read aloud, selected and found by the browser's search while the page is near the view. A page without words says that it is a picture without text: give pictures an `alt` or a `text`, and let people have the file through `href`. The page is announced once it has settled.",
  motion: "Nothing moves by itself. The pages jump to where you go, and don't glide past.",
  size: {
    limit: 8600,
    why: "Scrolling, zooming, a toolbar for wide and narrow frames, the words over a page and every way a file can fail are one job here. Apps that don't import it don't carry it.",
  },
  variables: [
    {
      name: "--glowyx-document-viewer-radius",
      type: "radius",
      default: "calc(var(--radius) * 1.25)",
      description: "The corner.",
    },
    {
      name: "--glowyx-document-viewer-height",
      default: "70svh",
      description: "The height, unless it fills the screen.",
    },
  ],
} as const satisfies Item;
